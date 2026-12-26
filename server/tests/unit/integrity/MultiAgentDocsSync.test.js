const fs = require('fs');
const path = require('path');

describe('Multi-Agent Documentation Sync (AGENTS.md & GEMINI.md)', () => {
  const rootDir = path.resolve(__dirname, '../../../../');
  const geminiPath = path.join(rootDir, 'GEMINI.md');
  const agentsPath = path.join(rootDir, 'AGENTS.md');

  test('RED-AGENTS-01: Root AGENTS.md exists and mirrors GEMINI.md XP/TDD & Memory Bank contract', () => {
    expect(fs.existsSync(geminiPath)).toBe(true);
    expect(fs.existsSync(agentsPath)).toBe(true);

    const geminiContent = fs.readFileSync(geminiPath, 'utf8');
    expect(geminiContent).toMatch(/AI SYSTEM RULES & WORKING PROTOCOL/);
    expect(geminiContent).toMatch(/memory-bank\/systemPatterns\.md/);
    expect(geminiContent).toMatch(/memory-bank\/activeContext\.md/);

    const agentsContent = fs.readFileSync(agentsPath, 'utf8');
    const requiredProtocolPatterns = [
      /GEMINI\.md/,
      /memory-bank\/systemPatterns\.md/,
      /memory-bank\/activeContext\.md/,
      /memory-bank\/progress\.md/,
      /Approved/i,
      /RED.*GREEN.*REFACTOR|Red-Green-Refactor/i,
    ];

    for (const pattern of requiredProtocolPatterns) {
      expect(agentsContent).toMatch(pattern);
    }
  });

  test('RED-AGENTS-02: AGENTS.md documents monorepo checks, port 5001 rule, Git remotes, and AGY+Codex coordination', () => {
    expect(fs.existsSync(agentsPath)).toBe(true);
    const agentsContent = fs.readFileSync(agentsPath, 'utf8');

    const requiredOperationalPatterns = [
      /server\//,
      /web\//,
      /client\//,
      /vitest/i,
      /jest/i,
      /5001/,
      /greenwich/,
      /origin/,
      /git worktree|same file/i,
    ];

    for (const pattern of requiredOperationalPatterns) {
      expect(agentsContent).toMatch(pattern);
    }
  });
});
