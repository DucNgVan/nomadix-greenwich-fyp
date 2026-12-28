const notificationRepository = require('../repositories/notification.repository');
const chatSocket = require('../realtime/chat.socket');
const pushProvider = require('../providers/push.provider');

const VALID_TYPES = new Set([
  'CHAT',
  'FLIGHT',
  'HOTEL',
  'TRIP',
  'SUPPORT',
  'REPORT',
  'EXPENSE',
  'SETTLEMENT',
  'INFO',
]);

function localizeServerPushNotification(title, message, language = 'en') {
  const rawTitle = String(title || '').trim();
  const rawMsg = String(message || '').trim();
  if (String(language || 'en').toLowerCase() !== 'vi') {
    return { title: rawTitle, message: rawMsg };
  }

  const statusMap = {
    OPEN: 'ĐANG MỞ',
    IN_PROGRESS: 'ĐANG XỬ LÝ',
    RESOLVED: 'ĐÃ GIẢI QUYẾT',
    CLOSED: 'ĐÃ ĐÓNG',
    APPROVED: 'ĐÃ DUYỆT',
  };

  let outTitle = rawTitle;
  let m;
  if ((m = /^Refund Approved\s*·\s*(.+)$/i.exec(rawTitle))) {
    outTitle = `Đã duyệt hoàn tiền · ${m[1]}`;
  } else if ((m = /^Refund Dispatched\s*·\s*(.+)$/i.exec(rawTitle))) {
    outTitle = `Đã chuyển khoản hoàn tiền · ${m[1]}`;
  } else if ((m = /^Flight Rescheduled\s*·\s*(.+)$/i.exec(rawTitle))) {
    outTitle = `Đổi lịch chuyến bay · ${m[1]}`;
  } else if ((m = /^Airline Schedule Change\s*·\s*(.+)$/i.exec(rawTitle))) {
    outTitle = `Hãng bay điều chỉnh lịch · ${m[1]}`;
  } else if ((m = /^Airline Voucher Issued\s*·\s*(.+)$/i.exec(rawTitle))) {
    outTitle = `Đã cấp tín dụng hoàn vé · ${m[1]}`;
  } else if ((m = /^Flight Cancelled\s*·\s*Refund Pending\s*\((.+?)\)$/i.exec(rawTitle))) {
    outTitle = `Đã hủy chuyến · Đang chờ hoàn tiền (${m[1]})`;
  } else if ((m = /^Ticket\s+([A-Z_]+)\s*·\s*(.+)$/i.exec(rawTitle))) {
    outTitle = `Phiếu hỗ trợ (${statusMap[m[1].toUpperCase()] || m[1]}) · ${m[2]}`;
  } else if (/^Flight Booking Confirmed$|^Flight Confirmed$/i.test(rawTitle)) {
    outTitle = 'Đặt vé máy bay thành công';
  } else if (/^Hotel Booking Confirmed$/i.test(rawTitle)) {
    outTitle = 'Đặt phòng khách sạn thành công';
  } else if (/^Booking Confirmed$/i.test(rawTitle)) {
    outTitle = 'Xác nhận đặt chỗ thành công';
  }

  let outMsg = rawMsg;
  if ((m = /^Refund of (.+?)(?: for booking ([^\s]+))? has been approved and dispatched\.?$/i.exec(rawMsg))) {
    const amt = /full eligible amount/i.test(m[1]) ? 'toàn bộ số tiền đủ điều kiện' : m[1];
    outMsg = `Khoản hoàn tiền ${amt}${m[2] ? ` cho mã đặt chỗ ${m[2]}` : ''} đã được phê duyệt và chuyển xử lý.`;
  } else if ((m = /^Your refund of (.+?) has been reconciled and sent to your payment method\.?$/i.exec(rawMsg))) {
    outMsg = `Khoản hoàn tiền ${m[1]} đã được đối soát và gửi về phương thức thanh toán của bạn.`;
  } else if ((m = /^Your flight ([^\s]+) has been updated \(Revision #(\d+)\)\./i.exec(rawMsg))) {
    outMsg = `Chuyến bay ${m[1]} của bạn đã được cập nhật (Lần chỉnh sửa #${m[2]}). Vui lòng kiểm tra lại hành lý ký gửi và vị trí ghế.`;
  } else if ((m = /^The airline updated your flight ([^\s]+)\./i.exec(rawMsg))) {
    outMsg = `Hãng bay đã thay đổi lịch chuyến bay ${m[1]}. Mở Vé của tôi để xác nhận giờ mới hoặc yêu cầu hoàn tiền miễn phí.`;
  } else if ((m = /^Your flight ([^\s]+) was cancelled and airline credit was issued\.?$/i.exec(rawMsg))) {
    outMsg = `Chuyến bay ${m[1]} đã hủy và tín dụng hãng bay đã được cấp.`;
  } else if ((m = /^Cancellation confirmed\.\s*Refund of (.+?) is queued for disbursement\.?$/i.exec(rawMsg))) {
    outMsg = `Xác nhận hủy vé thành công. Khoản hoàn tiền ${m[1]} đang chờ giải ngân.`;
  } else if ((m = /^Your support ticket "(.+?)" is now ([A-Z_]+)\.?$/i.exec(rawMsg))) {
    outMsg = `Yêu cầu hỗ trợ "${m[1]}" của bạn hiện ở trạng thái ${statusMap[m[2].toUpperCase()] || m[2]}.`;
  }

  return { title: outTitle, message: outMsg };
}

class NotificationService {
  async createAndEmitNotification({
    userId,
    type = 'INFO',
    title,
    message,
    metadata = {},
    language = null,
  }) {
    if (!userId || !title) return null;
    const normalizedType = VALID_TYPES.has(String(type).toUpperCase())
      ? String(type).toUpperCase()
      : 'INFO';

    const saved = await notificationRepository.create({
      userId: String(userId),
      type: normalizedType,
      title,
      message: message || title,
      metadata,
    });

    try {
      chatSocket.emitUserNotification(String(userId), saved);
    } catch (_) {
      // Non-fatal if socket server is not attached in unit tests
    }

    // Dispatch background native Expo Push Notification for registered mobile devices
    try {
      const devices = await notificationRepository.listPushTokensByUser(String(userId));
      if (devices.length > 0) {
        const pushMessages = devices.map((device) => {
          const targetLang = language || metadata?.language || device.language || 'en';
          const localized = localizeServerPushNotification(saved.title, saved.message, targetLang);
          return {
            to: device.token,
            title: localized.title,
            body: localized.message,
            data: {
              notificationId: saved.id,
              type: saved.type,
              ...(saved.metadata || {}),
            },
          };
        });
        await pushProvider.sendExpoPush(pushMessages);
      }
    } catch (_) {
      // Non-fatal so push delivery outages never block notification persistence
    }

    return saved;
  }

  async registerPushToken({ userId, token, platform = 'unknown', deviceName = '' }) {
    if (!pushProvider.isValidExpoPushToken(token)) {
      const err = new Error('Invalid Expo push token format');
      err.code = 'INVALID_PUSH_TOKEN';
      err.statusCode = 400;
      throw err;
    }

    return notificationRepository.upsertPushToken({
      userId,
      token,
      platform,
      deviceName,
    });
  }

  async unregisterPushToken({ userId, token }) {
    const removed = await notificationRepository.removePushToken({ userId, token });
    return { removed, token: String(token || '').trim() };
  }

  async notifyMany(userIds = [], payload = {}) {
    const uniqueIds = Array.from(
      new Set((Array.isArray(userIds) ? userIds : []).filter(Boolean).map((id) => String(id)))
    );
    const results = [];
    for (const uid of uniqueIds) {
      const item = await this.createAndEmitNotification({
        userId: uid,
        ...payload,
      });
      if (item) results.push(item);
    }
    return results;
  }

  async getUserNotifications(userId, limit = 50) {
    const notifications = await notificationRepository.listByUser(userId, limit);
    const unreadCount = notifications.filter((n) => !n.read).length;
    return { notifications, unreadCount };
  }

  async markAsRead(userId, notificationId) {
    const updated = await notificationRepository.markRead(userId, notificationId);
    const { unreadCount } = await this.getUserNotifications(userId);
    return { notification: updated, unreadCount };
  }

  async markAllAsRead(userId) {
    await notificationRepository.markAllRead(userId);
    return { unreadCount: 0 };
  }
}

module.exports = new NotificationService();
