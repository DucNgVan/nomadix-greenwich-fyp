const crypto = require('crypto');
const { PlannerInputSchema } = require('../agents/planner/schemas');
const { runMultiAgentPlanner } = require('../agents/planner/orchestrator');
const cacheService = require('./cache.service');

const memoryJobs = new Map();
const JOB_TTL_SECONDS = 1800;

async function persistJob(job) {
  memoryJobs.set(job.jobId, job);
  try {
    await cacheService.set(`nomadix:planner_job:${job.jobId}`, job, JOB_TTL_SECONDS);
  } catch (_) {}
}

async function getPlannerJob(jobId) {
  if (!jobId) return null;
  if (memoryJobs.has(jobId)) {
    return memoryJobs.get(jobId);
  }
  try {
    const cached = await cacheService.get(`nomadix:planner_job:${jobId}`);
    if (cached) {
      memoryJobs.set(jobId, cached);
      return cached;
    }
  } catch (_) {}
  return null;
}

function startPlannerJob(rawInput = {}, plannerOptions = {}) {
  const parsed = PlannerInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    const err = new Error(
      parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')
    );
    err.statusCode = 400;
    err.code = 'VALIDATION_ERROR';
    throw err;
  }

  const jobId = `pjob-${crypto.randomUUID()}`;
  const isVi = String(parsed.data.language || 'en').toLowerCase() === 'vi';
  const nowIso = new Date().toISOString();
  const initialJob = {
    jobId,
    status: 'PENDING',
    currentStage: 'QUEUED',
    stageLabel: isVi
      ? `Đang khởi tạo AI Lập kế hoạch Nomadix cho ${parsed.data.city}...`
      : `Initializing Nomadix AI Planner for ${parsed.data.city}...`,
    progressPct: 5,
    iteration: 0,
    city: parsed.data.city,
    createdAt: nowIso,
    updatedAt: nowIso,
    result: null,
    error: null,
  };

  memoryJobs.set(jobId, initialJob);
  persistJob(initialJob);

  setImmediate(async () => {
    let latest = {
      ...initialJob,
      status: 'RUNNING',
      currentStage: 'SCOUT_RESEARCH',
      stageLabel: isVi
        ? `Đang điều phối các tác nhân nghiên cứu cho ${parsed.data.city}...`
        : `Dispatching specialist research agents for ${parsed.data.city}...`,
      progressPct: 12,
      updatedAt: new Date().toISOString(),
    };
    await persistJob(latest);

    try {
      const result = await runMultiAgentPlanner(rawInput, {
        ...plannerOptions,
        onStageUpdate: (stageInfo) => {
          const cur = memoryJobs.get(jobId);
          if (cur && (cur.status === 'COMPLETED' || cur.status === 'FAILED')) return;
          latest = {
            ...latest,
            status: 'RUNNING',
            currentStage: stageInfo?.stage || 'RUNNING',
            stageLabel: stageInfo?.label || latest.stageLabel,
            progressPct: Number(stageInfo?.progressPct || latest.progressPct),
            iteration: Number(stageInfo?.iteration ?? latest.iteration),
            updatedAt: new Date().toISOString(),
          };
          memoryJobs.set(jobId, latest);
          cacheService.set(`nomadix:planner_job:${jobId}`, latest, JOB_TTL_SECONDS).catch(() => {});
        },
      });

      await persistJob({
        ...latest,
        status: 'COMPLETED',
        currentStage: 'COMPLETED',
        stageLabel: isVi
          ? 'Lịch trình hoàn chỉnh đã sẵn sàng!'
          : 'Complete perfectionist travel plan ready!',
        progressPct: 100,
        updatedAt: new Date().toISOString(),
        result,
        error: null,
      });
    } catch (err) {
      const failMsg =
        err?.message ||
        (isVi ? 'Không thể hoàn tất tạo lịch trình AI' : 'Planner job failed');
      await persistJob({
        ...latest,
        status: 'FAILED',
        currentStage: 'FAILED',
        stageLabel: failMsg,
        progressPct: 100,
        updatedAt: new Date().toISOString(),
        result: null,
        error: {
          code: err?.code || 'PLANNER_JOB_FAILED',
          message: failMsg,
        },
      });
    }

    const cleanupTimer = setTimeout(() => {
      memoryJobs.delete(jobId);
    }, JOB_TTL_SECONDS * 1000);
    if (typeof cleanupTimer.unref === 'function') cleanupTimer.unref();
  });

  return {
    jobId,
    status: initialJob.status,
    pollIntervalMs: 1500,
  };
}

module.exports = {
  startPlannerJob,
  getPlannerJob,
};
