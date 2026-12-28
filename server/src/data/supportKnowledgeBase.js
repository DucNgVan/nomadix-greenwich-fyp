/**
 * Authoritative Nomadix Help Center Knowledge Base (Tier-0 Self-Service & Tier-1 AI RAG Grounding).
 * Covers 100% of Nomadix features across 7 structured categories (21 detailed step-by-step guides)
 * in both English and Vietnamese.
 */

const KB_CATEGORIES = [
  {
    id: 'BOOKING',
    label: 'Flights & Hotels',
    labelVi: 'Chuyến bay & Khách sạn',
    icon: 'plane',
    description: 'Booking, PNR, changes, refunds & vouchers',
    descriptionVi: 'Đặt vé, mã đặt chỗ, đổi vé, hoàn tiền và phiếu nhận phòng',
  },
  {
    id: 'PLANNER',
    label: 'AI Trip Planner',
    labelVi: 'AI Lập lịch trình',
    icon: 'sparkles',
    description: '5-Agent AI itineraries, Pace, Maps & Stop Editing',
    descriptionVi: 'Lịch trình AI 5 tác tử, nhịp độ, bản đồ và chỉnh sửa điểm dừng',
  },
  {
    id: 'SQUAD',
    label: 'Squad & Roles',
    labelVi: 'Nhóm & Phân quyền',
    icon: 'users',
    description: 'Invites, OWNER/EDITOR/VIEWER, Packing & Squad Chat',
    descriptionVi: 'Mời bạn bè, quyền trưởng nhóm/thành viên, hành lý chung và trò chuyện nhóm',
  },
  {
    id: 'EXPENSES',
    label: 'Bill Splitting',
    labelVi: 'Chia hóa đơn',
    icon: 'wallet',
    description: '3-Mode splits, receipt upload & Greedy settlement',
    descriptionVi: 'Chia tiền 3 chế độ, ảnh hóa đơn và tối giản công nợ nhóm',
  },
  {
    id: 'PRIVACY_EXPLORE',
    label: 'Memories & Explore',
    labelVi: 'Kỷ niệm & Khám phá',
    icon: 'shield-check',
    description: 'Stop photos, 3-level privacy, Fork AI & Reporting',
    descriptionVi: 'Ảnh điểm dừng, quyền riêng tư 3 cấp, sao chép lịch trình và báo cáo vi phạm',
  },
  {
    id: 'GAMIFICATION',
    label: 'Levels & Badges',
    labelVi: 'Cấp độ & Huy hiệu',
    icon: 'award',
    description: 'XP rules, Level Frames, City Stamps & Public Profile',
    descriptionVi: 'Quy tắc điểm kinh nghiệm, khung cấp độ, dấu ấn thành phố và hồ sơ công khai',
  },
  {
    id: 'ACCOUNT',
    label: 'Account & Alerts',
    labelVi: 'Tài khoản & Thông báo',
    icon: 'settings',
    description: 'OAuth, Phone OTP reset, Notifications & Security',
    descriptionVi: 'Đăng nhập nhanh, khôi phục mật khẩu OTP, thông báo và bảo mật tài khoản',
  },
];

const KB_ARTICLES = [
  // ── 1. FLIGHTS & HOTELS (BOOKING) ───────────────────────────────────────────
  {
    id: 'kb-flight-change-refund',
    legacyFaqId: 'faq-1',
    category: 'BOOKING',
    title: 'How do I change or refund my flight ticket?',
    titleVi: 'Làm thế nào để đổi hoặc hoàn vé máy bay?',
    summary: 'Self-service fare-rule lookup, schedule changes, and airline cancellation refunds via My Tickets.',
    summaryVi: 'Tự tra cứu điều kiện giá vé, đổi giờ bay hoặc yêu cầu hoàn tiền trực tiếp trong mục Vé của tôi.',
    answer:
      'Open Profile → My Tickets (or tap Ticket Support & Refunds Center). Select your flight PNR to inspect real-time carrier fare rules, request a flight reschedule, or submit a cancellation refund. Eligible requests create a tracked Refund Request ticket and notify you once dispatched.',
    answerVi:
      'Mở Hồ sơ → Vé của tôi (hoặc chạm Trung tâm Hỗ trợ & Hoàn vé). Chọn mã đặt chỗ chuyến bay của bạn để xem điều kiện vé theo thời gian thực, yêu cầu đổi chuyến hoặc gửi yêu cầu hủy vé hoàn tiền. Các yêu cầu hợp lệ sẽ tự động tạo phiếu theo dõi hoàn tiền và gửi thông báo ngay khi được xử lý.',
    steps: [
      'Go to Profile → My Tickets and select your confirmed flight ticket.',
      'Tap "Ticket Support & Refunds" and switch between Refund or Change Flight.',
      'Review the real-time airline penalty and net refund estimate before confirming.',
      'Track refund approval status in Help & Support → My Support Requests or Notifications.',
    ],
    stepsVi: [
      'Vào Hồ sơ → Vé của tôi và chọn vé máy bay đã xác nhận.',
      'Chạm "Hỗ trợ & Hoàn vé" rồi chọn tab Hoàn tiền hoặc Đổi chuyến bay.',
      'Kiểm tra phí hãng bay và số tiền hoàn ước tính theo thời gian thực trước khi xác nhận.',
      'Theo dõi tiến độ duyệt hoàn tiền trong Trợ giúp & Hỗ trợ → Yêu cầu hỗ trợ của tôi hoặc mục Thông báo.',
    ],
    keywords: [
      'flight', 'ticket', 'refund', 'cancel', 'reschedule', 'change flight', 'pnr', 'duffel', 'airline',
      'vé máy bay', 'hoàn vé', 'đổi vé', 'đổi giờ bay', 'hủy vé', 'hoàn tiền',
    ],
  },
  {
    id: 'kb-flight-booking-pnr',
    category: 'BOOKING',
    title: 'How to search flights, pick seats & view your Boarding Pass',
    titleVi: 'Cách tìm chuyến bay, chọn ghế và xem thẻ lên tàu bay',
    summary: 'Search live Vietnam & international routes, choose seats/ancillaries, and open your digital boarding pass.',
    summaryVi: 'Tìm đường bay nội địa và quốc tế, chọn ghế ngồi, hành lý ký gửi và mở thẻ lên tàu bay điện tử.',
    answer:
      'Open the Flights tab, choose origin/destination airports, departure date, and cabin class, then filter by Direct Only, price, or duration. After selecting a flight and seat map, your confirmed PNR and digital boarding pass are saved immediately under Profile → My Tickets with an instant FLIGHT notification.',
    answerVi:
      'Mở mục Chuyến bay, chọn sân bay đi/đến, ngày khởi hành và hạng ghế, sau đó lọc theo Bay thẳng, giá vé hoặc thời gian bay. Sau khi chọn ghế và hoàn tất thanh toán, mã đặt chỗ cùng thẻ lên tàu bay điện tử sẽ được lưu ngay trong Hồ sơ → Vé của tôi kèm thông báo tức thì.',
    steps: [
      'Open the Flights tab and enter Origin, Destination, and Departure Date.',
      'Filter by Direct Flights, Max Price, or Sort by lowest fare / shortest duration.',
      'Select your seat, baggage ancillaries, and complete checkout.',
      'View your PNR and barcode boarding pass anytime in Profile → My Tickets.',
    ],
    stepsVi: [
      'Mở mục Chuyến bay và nhập Điểm đi, Điểm đến cùng Ngày khởi hành.',
      'Lọc theo Bay thẳng, Giá tối đa hoặc sắp xếp theo giá thấp nhất / thời gian ngắn nhất.',
      'Chọn ghế ngồi, hành lý bổ sung và hoàn tất thanh toán.',
      'Xem mã đặt chỗ và mã vạch thẻ lên tàu bay bất cứ lúc nào trong Hồ sơ → Vé của tôi.',
    ],
    keywords: [
      'book flight', 'boarding pass', 'seat', 'baggage', 'search flight', 'e-ticket',
      'đặt vé', 'chọn ghế', 'hành lý', 'thẻ lên máy bay', 'tìm chuyến bay',
    ],
  },
  {
    id: 'kb-hotel-cancel-policy',
    legacyFaqId: 'faq-2',
    category: 'BOOKING',
    title: 'Can I cancel my hotel reservation or modify check-in dates?',
    titleVi: 'Tôi có thể hủy đặt phòng khách sạn hoặc đổi ngày nhận phòng không?',
    summary: 'Free cancellation windows, voucher lookup, and check-in instructions under My Bookings.',
    summaryVi: 'Thời hạn hủy phòng miễn phí, tra cứu phiếu nhận phòng và hướng dẫn nhận phòng trong Đặt phòng của tôi.',
    answer:
      'Cancellation rules depend on the room rate you booked. Stays tagged "Free Cancellation" can be cancelled directly in Profile → My Bookings up to 24 hours before check-in for a 100% refund. For non-refundable or special check-in requests, open the voucher and attach it to a support request.',
    answerVi:
      'Quy định hủy phòng phụ thuộc vào gói giá bạn đã chọn. Các phòng có nhãn "Hủy miễn phí" có thể tự hủy trực tiếp trong Hồ sơ → Đặt phòng của tôi trước giờ nhận phòng 24 giờ để nhận hoàn tiền 100%. Với phòng không hoàn hủy hoặc yêu cầu nhận phòng sớm, hãy mở phiếu đặt phòng và đính kèm mã phiếu vào yêu cầu hỗ trợ.',
    steps: [
      'Open Profile → My Bookings and select your hotel voucher (HTL-...).',
      'Check the rate cancellation policy and free cancellation deadline.',
      'Cancel directly if within the free window, or message our desk with your HTL voucher code for early check-in/date edits.',
    ],
    stepsVi: [
      'Mở Hồ sơ → Đặt phòng của tôi và chọn phiếu nhận phòng (HTL-...).',
      'Kiểm tra điều kiện hủy phòng và hạn chót được hủy miễn phí.',
      'Tự hủy nếu còn trong thời hạn miễn phí, hoặc gửi tin nhắn kèm mã HTL tới bộ phận hỗ trợ nếu cần đổi ngày / nhận phòng sớm.',
    ],
    keywords: [
      'hotel', 'reservation', 'cancel hotel', 'check-in', 'voucher', 'free cancellation', 'stay', 'resort',
      'khách sạn', 'hủy phòng', 'đặt phòng', 'nhận phòng sớm', 'đổi ngày khách sạn',
    ],
  },

  // ── 2. AI TRIP PLANNER & MAPS (PLANNER) ─────────────────────────────────────
  {
    id: 'kb-ai-multi-agent-planner',
    category: 'PLANNER',
    title: 'How does the 5-Agent AI Trip Planner work?',
    titleVi: 'AI Lập lịch trình 5 Tác tử hoạt động như thế nào?',
    summary: 'Scout, Weather, Budget, Synthesizer & Critic agents build balanced, rain-aware, closed-loop itineraries.',
    summaryVi: 'Các tác tử Khám phá, Thời tiết, Ngân sách, Tổng hợp và Kiểm định cùng tạo lịch trình khép kín, cân đối và tránh mưa.',
    answer:
      'Tap Plan → + New Plan to launch the 5-step Trip Wizard. Nomadix runs 5 specialized AI agents in parallel: Scout (discovers & ranks real places), Weather (checks live Open-Meteo rain forecasts), Budget (fits your spend caps), Synthesizer (builds the schedule), and Critic (verifies zero hallucinations, balanced days, no consecutive sit-down restaurants, and open hours).',
    answerVi:
      'Chạm Lịch trình → + Tạo kế hoạch mới để mở trình hướng dẫn 5 bước. Nomadix chạy song song 5 tác tử AI chuyên biệt: Khám phá (tìm địa điểm có thật và xếp hạng), Thời tiết (kiểm tra dự báo mưa Open-Meteo theo thời gian thực), Ngân sách (cân đối mức chi tiêu), Tổng hợp (sắp xếp khung giờ và bữa ăn) và Kiểm định (đảm bảo không địa điểm ảo, giờ mở cửa hợp lệ và phân bổ đều từng ngày).',
    steps: [
      'Open Plan tab and tap "+ New Plan".',
      'Enter destination city, dates, optional custom trip name, and hotel stay (or Skip to anchor at City Center).',
      'Pick your Trip Pace (Relaxed 2–3/day, Balanced 3–4/day, Packed 5–6/day) and optional fixed Anchor Points.',
      'Wait for the full-screen Multi-Agent progress card to finalize your verified route and interactive Mapbox map.',
    ],
    stepsVi: [
      'Mở mục Lịch trình và chạm "+ Tạo kế hoạch mới".',
      'Nhập thành phố điểm đến, ngày đi/về, tên chuyến đi tùy chọn và nơi lưu trú (hoặc bỏ qua để neo tại trung tâm thành phố).',
      'Chọn nhịp độ (Thư giãn 2–3 điểm/ngày, Cân bằng 3–4 điểm/ngày, Khám phá dày 5–6 điểm/ngày) và các điểm hẹn cố định nếu có.',
      'Chờ màn hình tiến trình Đa tác tử hoàn tất lộ trình đã xác thực cùng bản đồ tương tác.',
    ],
    keywords: [
      'ai planner', 'multi-agent', 'generate plan', 'create trip', 'pace', 'relaxed', 'balanced', 'packed', 'anchor', 'weather', 'hotel loop',
      'tạo lịch trình', 'tạo plan', 'ai lập kế hoạch', 'nhịp độ', 'thời tiết', 'khách sạn',
    ],
  },
  {
    id: 'kb-direct-stop-edit',
    category: 'PLANNER',
    title: 'How to swap, move, add, or optimize stops directly in your Plan',
    titleVi: 'Cách đổi, chuyển ngày, thêm hoặc tối ưu điểm dừng ngay trong lịch trình',
    summary: 'Use Cross-Day Swap, Move & Drop, Swap with New Place, and 1-tap Undo without regenerating the whole trip.',
    summaryVi: 'Hỗ trợ hoán đổi liên ngày, chuyển sang ngày khác, thay điểm mới và hoàn tác 1 chạm mà không cần tạo lại cả chuyến đi.',
    answer:
      'Inside Plan Details → Itinerary, tap "Swap" on any stop card (or inside Stop Details) to replace it instantly. If the spot you pick is already on another day, Nomadix automatically lets you Cross-Day Swap or Move & Drop with zero duplicates and re-optimizes daily driving routes & transit times in under 50ms. You can also Undo the last edit with 1 tap.',
    answerVi:
      'Trong Chi tiết lịch trình → Lộ trình, chạm "Đổi điểm" trên bất kỳ thẻ điểm dừng nào (hoặc bên trong Chi tiết điểm dừng) để thay thế ngay lập tức. Nếu địa điểm được chọn đã nằm ở ngày khác, hệ thống tự động gợi ý Hoán đổi liên ngày hoặc Chuyển ngày mà không bị trùng lặp, đồng thời tính lại quãng đường và thời gian di chuyển. Bạn cũng có thể bấm Hoàn tác chỉ với 1 chạm.',
    steps: [
      'Open your trip in Plan → Itinerary tab (requires OWNER or EDITOR role).',
      'Tap "Swap" on any stop card or tap "+ Add Stop" to insert a spot.',
      'Choose a nearby corridor alternative or pick a spot from another day (Cross-Day Swap / Move & Drop).',
      'Mapbox pins, routes, and driving durations recalculate automatically. Tap Undo if you change your mind.',
    ],
    stepsVi: [
      'Mở chuyến đi của bạn tại Lịch trình → Lộ trình (yêu cầu quyền Trưởng nhóm).',
      'Chạm "Đổi điểm" trên thẻ điểm dừng bất kỳ hoặc bấm "+ Thêm điểm" để chèn điểm mới.',
      'Chọn địa điểm thay thế gần tuyến đường hoặc chọn điểm từ ngày khác để Hoán đổi / Di chuyển.',
      'Ghim bản đồ, tuyến đường và thời gian di chuyển sẽ tự động cập nhật; chạm Hoàn tác nếu muốn quay lại.',
    ],
    keywords: [
      'swap stop', 'edit stop', 'change place', 'move stop', 'add stop', 'undo', 'optimize route', 'map',
      'đổi địa điểm', 'tráo điểm', 'sửa lịch trình', 'thêm điểm', 'bản đồ', 'hoàn tác',
    ],
  },
  {
    id: 'kb-plan-active-history-rename',
    category: 'PLANNER',
    title: 'How to rename, delete, or view Completed plans in History',
    titleVi: 'Cách đổi tên, xóa hoặc xem các chuyến đi đã hoàn thành trong Lịch sử',
    summary: 'Manage Active vs History tabs, edit custom trip names, and remove unwanted itineraries.',
    summaryVi: 'Quản lý mục Đang diễn ra và Lịch sử, chỉnh sửa tên chuyến đi hoặc xóa lịch trình không còn sử dụng.',
    answer:
      'On the Plan Hub, ongoing trips live under the "Active" tab while 100% completed trips move automatically to the "History" tab. Trip Owners & Editors can rename any plan via the Edit icon on the plan card or inside Plan Details; only the Trip Owner can permanently delete a plan.',
    answerVi:
      'Tại trang Lịch trình, các chuyến đi chưa hoàn tất nằm ở mục "Đang diễn ra", còn các chuyến đi đã hoàn thành 100% sẽ tự động chuyển sang mục "Lịch sử". Trưởng nhóm có thể đổi tên lịch trình qua biểu tượng chỉnh sửa trên thẻ hoặc trong chi tiết chuyến đi, và chỉ Trưởng nhóm mới có quyền xóa vĩnh viễn.',
    steps: [
      'Open the Plan tab and toggle between "Active (N)" and "History (M)" pills.',
      'To rename: tap the Edit icon on a plan card or header (available to OWNER and EDITOR).',
      'To delete: tap the Trash icon and confirm (available exclusively to the Trip OWNER).',
    ],
    stepsVi: [
      'Mở mục Lịch trình và chuyển qua lại giữa tab "Đang diễn ra" và "Lịch sử".',
      'Để đổi tên: chạm biểu tượng bút sửa trên thẻ chuyến đi hoặc tiêu đề chi tiết.',
      'Để xóa: chạm biểu tượng thùng rác và xác nhận (chỉ dành riêng cho Trưởng nhóm).',
    ],
    keywords: [
      'rename plan', 'delete plan', 'history', 'completed trip', 'active tab',
      'đổi tên plan', 'xóa plan', 'lịch sử chuyến đi', 'hoàn thành chuyến đi',
    ],
  },

  // ── 3. SQUAD COLLABORATION & ROLES (SQUAD) ──────────────────────────────────
  {
    id: 'kb-squad-invite-join',
    category: 'SQUAD',
    title: 'How to invite friends to a Plan or join using an Invite Code',
    titleVi: 'Cách mời bạn bè vào lịch trình hoặc tham gia bằng mã mời',
    summary: 'Invite registered Nomadix travelers by email or share your trip link/code (nomadix.app/join/...).',
    summaryVi: 'Mời thành viên đã đăng ký qua email hoặc chia sẻ liên kết/mã tham gia chuyến đi.',
    answer:
      'Open Plan Details → Manage tab (or tap the Invite icon in the header). Enter a registered traveler\'s email (or pick from live suggestions) and choose EDITOR or VIEWER role. Invited travelers immediately receive a real-time notification and see a Pending Squad Invitation banner on their Plan Hub to Accept or Decline — or they can tap "Join" and paste the Invite Code.',
    answerVi:
      'Mở Chi tiết lịch trình → mục Quản lý (hoặc biểu tượng Mời trên thanh tiêu đề). Nhập email người dùng đã đăng ký (hoặc chọn từ gợi ý) và gửi lời mời. Người được mời sẽ nhận thông báo tức thì kèm thẻ Lời mời đang chờ trên trang Lịch trình để Chấp nhận / Từ chối, hoặc họ có thể bấm "Tham gia" và dán mã mời.',
    steps: [
      'Open your trip → Manage tab → tap "+ Invite".',
      'Search or type the traveler\'s registered Nomadix email and select EDITOR or VIEWER.',
      'Or copy the Shareable Invite Code (e.g., nomadix.app/join/nx...) from Manage or the Plan Card.',
      'Your friend opens Plan → taps Accept on Pending Invitations (or taps Join and enters the code).',
    ],
    stepsVi: [
      'Mở chuyến đi → mục Quản lý → chạm "+ Mời thành viên".',
      'Tìm hoặc nhập email tài khoản Nomadix của bạn bè để gửi lời mời.',
      'Hoặc sao chép Mã mời chia sẻ (nomadix.app/join/nx...) từ mục Quản lý hoặc thẻ chuyến đi.',
      'Bạn bè mở mục Lịch trình → chạm Chấp nhận lời mời (hoặc bấm Tham gia và dán mã mời).',
    ],
    keywords: [
      'invite', 'squad', 'collaborator', 'join code', 'pending invitation', 'share trip', 'add member',
      'mời bạn', 'thêm người', 'mã mời', 'lời mời', 'tham gia plan', 'nhóm',
    ],
  },
  {
    id: 'kb-squad-roles',
    category: 'SQUAD',
    title: 'Squad Roles: OWNER, EDITOR & VIEWER Permissions',
    titleVi: 'Phân quyền trong nhóm: Trưởng nhóm và Thành viên',
    summary: 'Exact permission breakdown for Trip Owners and Squad Members (including legacy Editor/Viewer compatibility).',
    summaryVi: 'Chi tiết quyền hạn của Trưởng nhóm và Thành viên tham gia chuyến đi.',
    answer:
      'Nomadix enforces role-based access on both the server and app:\n• OWNER: Full control — manage itinerary, mark stop completion, manage privacy settings, invite/remove members, rename, and delete the plan.\n• MEMBER (USER · compatible with legacy EDITOR/VIEWER invites): Can view the full itinerary, map, expenses, and packing list, upload stop check-in photos, log group expenses, toggle packing items assigned to them, participate in Private Squad Chat, and leave the trip — cannot mark stops complete or delete the plan.',
    answerVi:
      'Nomadix kiểm soát quyền chặt chẽ trên cả máy chủ và ứng dụng:\n• Trưởng nhóm: Toàn quyền quản trị — chỉnh sửa hoặc đánh dấu hoàn thành điểm dừng, cài đặt quyền riêng tư, mời/xóa thành viên và xóa kế hoạch.\n• Thành viên: Có thể xem toàn bộ lộ trình và bản đồ, thêm ảnh kỷ niệm tại điểm dừng, ghi nhận chi phí nhóm, đánh dấu đồ dùng được giao cho mình trong danh sách hành lý và trò chuyện trong Nhóm.\n• Thành viên có thể rời chuyến đi bất kỳ lúc nào trong mục Quản lý.',
    steps: [
      'Review and manage squad members anytime in Plan → Manage → Squad Roster.',
      'Only the Trip Owner can check off completed stops and remove the plan; Members can contribute photos, expenses, and assigned packing items.',
      'Any member can tap "Leave This Trip" in Manage to remove themselves cleanly.',
    ],
    stepsVi: [
      'Trưởng nhóm quản lý danh sách thành viên trong Lịch trình → Quản lý → Thành viên nhóm.',
      'Thành viên được thêm ảnh kỷ niệm, thêm chi phí nhóm và đánh dấu món đồ được giao cho mình.',
      'Bất kỳ thành viên nào cũng có thể chạm "Rời khỏi chuyến đi" trong mục Quản lý.',
    ],
    keywords: [
      'role', 'owner', 'editor', 'viewer', 'read only', 'permission', 'cannot edit', 'remove member', 'leave trip',
      'quyền', 'phân quyền', 'chỉ xem', 'không sửa được', 'xóa thành viên', 'rời nhóm', 'trưởng nhóm', 'thành viên',
    ],
  },
  {
    id: 'kb-squad-chat-packing-realtime',
    category: 'SQUAD',
    title: 'Private Squad Chat, Shared Packing Checklist & Real-Time Sync',
    titleVi: 'Trò chuyện nhóm riêng tư, Danh sách hành lý chung và Đồng bộ tức thì',
    summary: 'Everything syncs instantaneously across all squad devices via WebSockets (Socket.IO).',
    summaryVi: 'Mọi tin nhắn, ảnh check-in, chi phí và hành lý được đồng bộ trực tiếp giữa các thiết bị trong nhóm.',
    answer:
      'Every trip includes a dedicated Private Squad Chat tab (accessible strictly to invited squad members, never strangers) and a real database-backed Packing Checklist in Manage. Whenever a teammate sends a message, uploads a stop photo, checks off a packing item, or logs an expense, Socket.IO pushes the update live to every squad member\'s phone within milliseconds.',
    answerVi:
      'Mỗi chuyến đi đều có mục Trò chuyện nhóm riêng tư (chỉ thành viên được mời mới truy cập được) và Danh sách hành lý chung lưu trữ trên cơ sở dữ liệu trong mục Quản lý. Khi một thành viên nhắn tin, tải ảnh check-in, đánh dấu món đồ hoặc thêm chi phí, thay đổi sẽ được đẩy đồng bộ ngay lập tức tới các thành viên còn lại.',
    steps: [
      'Open Plan Details → Chat tab to coordinate privately with your squad (new messages trigger live notifications).',
      'Open Plan Details → Manage tab → Shared Packing Checklist to add, categorize, assign, check off, or delete real items.',
      'Ensure you are online; if your phone wakes from background, Nomadix automatically resyncs all trip data.',
    ],
    stepsVi: [
      'Mở Chi tiết lịch trình → mục Trò chuyện để trao đổi riêng tư với nhóm (có thông báo tin nhắn mới).',
      'Mở Chi tiết lịch trình → mục Quản lý → Danh sách hành lý chung để thêm, phân công và đánh dấu đồ mang theo.',
      'Đảm bảo kết nối mạng ổn định; khi quay lại ứng dụng, dữ liệu chuyến đi tự động đồng bộ mới nhất.',
    ],
    keywords: [
      'squad chat', 'packing list', 'real-time', 'sync', 'reload', 'socket', 'checklist',
      'nhắn tin nhóm', 'đồ mang theo', 'hành lý chung', 'đồng bộ thời gian thật', 'chậm cập nhật',
    ],
  },

  // ── 4. GROUP EXPENSES & BILL SPLITTING (EXPENSES) ───────────────────────────
  {
    id: 'kb-expense-split-algorithm',
    legacyFaqId: 'faq-3',
    category: 'EXPENSES',
    title: 'How does the Squad expense splitting & Greedy debt settlement work?',
    titleVi: 'Tính năng chia tiền nhóm và tối giản công nợ hoạt động như thế nào?',
    summary: 'Split bills Equally, By Amount, or By Items (with tax/tip) and condense group debts to minimal transfers.',
    summaryVi: 'Hỗ trợ chia đều, chia theo số tiền hoặc theo từng món (kèm thuế/phí) và rút gọn số lần chuyển khoản.',
    answer:
      'In Plan Details → Expenses, tap "+ Log New Expense" to record shared costs and attach a real Camera/Gallery receipt photo. Choose between 3 split modes: Equal, By Amount, or By Items (assign specific dishes/drinks with automatic proportional tax & tip). Nomadix\'s O(N log N) Greedy Minimum Cash-Flow algorithm then condenses tangled multi-person debts into at most N-1 direct payments.',
    answerVi:
      'Trong Chi tiết lịch trình → mục Chi phí, chạm "+ Thêm chi phí mới" để ghi nhận khoản chi chung và đính kèm ảnh hóa đơn từ máy ảnh hoặc thư viện. Chọn 1 trong 3 chế độ: Chia đều, Theo số tiền hoặc Theo từng món (phân bổ thuế và tiền thưởng theo tỷ lệ). Thuật toán tối ưu dòng tiền sẽ rút gọn các khoản nợ chéo thành tối đa N-1 giao dịch chuyển khoản trực tiếp.',
    steps: [
      'Open Plan Details → Expenses tab and tap "+ Log New Expense".',
      'Enter total amount, payer, optional receipt photo (Camera or Library), and pick Equal / By Amount / By Items.',
      'Review the simplified "Who Owes Whom" settlement list generated automatically.',
      'Tap "Settle Up" once a teammate transfers money to mark the debt cleared.',
    ],
    stepsVi: [
      'Mở Chi tiết lịch trình → mục Chi phí và chạm "+ Thêm chi phí mới".',
      'Nhập tổng tiền, người trả, ảnh hóa đơn tùy chọn và chọn Chia đều / Theo số tiền / Theo từng món.',
      'Xem bảng tổng hợp "Ai nợ ai" đã được tối giản tự động.',
      'Chạm "Tất toán" khi thành viên đã chuyển tiền xong để đánh dấu hoàn tất.',
    ],
    keywords: [
      'expense', 'split bill', 'debt', 'settle up', 'greedy', 'receipt', 'by items', 'equal', 'by amount',
      'chia tiền', 'chi tiêu nhóm', 'hóa đơn', 'thanh toán nợ', 'quỹ nhóm', 'công nợ',
    ],
  },
  {
    id: 'kb-payment-security',
    legacyFaqId: 'faq-4',
    category: 'EXPENSES',
    title: 'Is my payment card information secure on Nomadix?',
    titleVi: 'Thông tin thẻ thanh toán của tôi trên Nomadix có an toàn không?',
    summary: 'PCI-DSS Level 1 tokenization, zero CVV storage, and strict validation on card checkout.',
    summaryVi: 'Mã hóa chuẩn PCI-DSS cấp độ 1, tuyệt đối không lưu mã bảo mật CVV trên máy chủ.',
    answer:
      'All payment card transactions are tokenized using PCI-DSS Level 1 compliant encryption. Nomadix never stores your full card number or CVV/CVC security code on our servers — only a masked last-4-digits reference is retained for your saved Payment Methods list.',
    answerVi:
      'Mọi giao dịch thẻ thanh toán đều được mã hóa token theo tiêu chuẩn bảo mật PCI-DSS cấp độ 1. Nomadix tuyệt đối không lưu số thẻ đầy đủ hay mã bảo mật CVV/CVC trên máy chủ — hệ thống chỉ giữ 4 chữ số cuối đã che để hiển thị trong danh sách Phương thức thanh toán đã lưu.',
    steps: [
      'Manage saved cards under Profile → Payment Methods.',
      'Delete any saved card at any time with 1 tap.',
      'If you suspect an unauthorized charge, open the AI Assistant and request immediate Priority Refund escalation.',
    ],
    stepsVi: [
      'Quản lý thẻ đã lưu tại Hồ sơ → Phương thức thanh toán.',
      'Xóa bất kỳ thẻ nào đã lưu chỉ với 1 chạm.',
      'Nếu phát hiện giao dịch bất thường, mở Trợ lý AI hỗ trợ để yêu cầu chuyển chuyên viên xử lý ưu tiên ngay.',
    ],
    keywords: [
      'payment', 'card', 'cvv', 'pci', 'security', 'visa', 'mastercard', 'safe',
      'thẻ thanh toán', 'bảo mật thẻ', 'an toàn thanh toán', 'lộ thẻ',
    ],
  },

  // ── 5. MEMORIES, PRIVACY & EXPLORE (PRIVACY_EXPLORE) ────────────────────────
  {
    id: 'kb-stop-memories-photos',
    category: 'PRIVACY_EXPLORE',
    title: 'How to attach real check-in photos to stops in your Plan',
    titleVi: 'Cách thêm ảnh check-in thực tế vào các điểm dừng trong lịch trình',
    summary: 'Tap any stop card, use the unified Add Photo popup (Camera or Library), and upload securely to Cloudflare R2.',
    summaryVi: 'Chạm vào thẻ điểm dừng, chọn chụp từ máy ảnh hoặc thư viện ảnh để lưu trữ an toàn trên đám mây Cloudflare R2.',
    answer:
      'Tap any stop card (or its completion check circle) in Plan → Itinerary to open Stop Details. Tap "Add Photo" and choose Camera or Photo Library. Your photo uploads permanently to Cloudflare R2 cloud storage, appears directly on the stop card thumbnail strip, syncs in real time to your squad, and stays 100% PRIVATE unless you explicitly opt in.',
    answerVi:
      'Chạm vào thẻ điểm dừng bất kỳ trong Lịch trình → Lộ trình để mở Chi tiết điểm dừng. Chạm "Thêm ảnh" và chọn Máy ảnh hoặc Thư viện ảnh. Ảnh sẽ được tải lên lưu trữ an toàn trên Cloudflare R2, hiển thị xem trước ngay trên thẻ điểm dừng, đồng bộ tới cả nhóm và được giữ RIÊNG TƯ 100% trừ khi bạn chủ động chia sẻ.',
    steps: [
      'Open Plan Details → Itinerary and tap any stop card.',
      'Tap "Add Photo" → choose Camera or Photo Library.',
      'Add an optional note; the photo saves privately to your trip and unlocks Verified City Stamps.',
    ],
    stepsVi: [
      'Mở Chi tiết lịch trình → Lộ trình và chạm vào thẻ điểm dừng bất kỳ.',
      'Chạm "Thêm ảnh" → chọn Máy ảnh hoặc Thư viện ảnh.',
      'Thêm ghi chú tùy chọn; ảnh được lưu riêng tư cho chuyến đi và mở khóa Huy hiệu thành phố xác thực.',
    ],
    keywords: [
      'photo', 'memory', 'check-in', 'upload', 'camera', 'gallery', 'r2', 'stop photo',
      'ảnh check-in', 'thêm ảnh', 'tải ảnh', 'kỷ niệm', 'chụp ảnh', 'không hiện ảnh',
    ],
  },
  {
    id: 'kb-privacy-consent-revoke',
    category: 'PRIVACY_EXPLORE',
    title: 'Privacy-First Publishing: 3 Consent Levels & 1-Tap Instant Revoke',
    titleVi: 'Chia sẻ ưu tiên quyền riêng tư: 3 mức đồng ý & Thu hồi 1 chạm',
    summary: 'Every trip is Private by Default; share Route Only or Selected Photos, and revoke back to Private anytime.',
    summaryVi: 'Mọi chuyến đi mặc định Riêng tư; bạn chọn chỉ chia sẻ Tuyến đường hoặc Ảnh đã chọn và có thể thu hồi tức thì.',
    answer:
      'Every Nomadix trip starts strictly PRIVATE. When you finish a trip (or tap the Privacy Shield icon in Plan Details), you can optionally choose:\n1. Private Only (hidden from Explore)\n2. Public Route Only (Photos Hidden)\n3. Public Route + Selected Photos (only the exact photos you tick)\nOpt-in toggles for Anonymized Budget Reference and Anonymous POI Grounding default strictly OFF. Tap Revoke anytime to pull your trip off Explore instantly.',
    answerVi:
      'Mọi chuyến đi trên Nomadix mặc định hoàn toàn RIÊNG TƯ. Khi kết thúc chuyến đi (hoặc chạm biểu tượng Khiên bảo mật trong Chi tiết lịch trình), bạn có thể tùy chọn:\n1. Chỉ riêng tư (ẩn khỏi mục Khám phá)\n2. Công khai tuyến đường (ẩn toàn bộ ảnh)\n3. Công khai tuyến đường + ảnh đã chọn (chỉ hiển thị đúng các ảnh bạn đánh dấu)\nCác tùy chọn đóng góp dữ liệu ẩn danh mặc định TẮT và bạn có thể chạm Thu hồi bất cứ lúc nào.',
    steps: [
      'Open Plan Details and tap the Privacy Shield button in the header (OWNER/EDITOR).',
      'Select your preferred privacy level and tick specific photos if using Level 3.',
      'Tap Save — changes apply immediately. Tap "Revoke to Private" anytime to unpublish instantly.',
    ],
    stepsVi: [
      'Mở Chi tiết lịch trình và chạm nút Khiên quyền riêng tư trên tiêu đề (dành cho Trưởng nhóm).',
      'Chọn mức độ hiển thị mong muốn và chọn từng ảnh cụ thể nếu chia sẻ kèm ảnh.',
      'Chạm Lưu để áp dụng ngay, hoặc chạm "Thu hồi về riêng tư" để gỡ khỏi Khám phá tức thì.',
    ],
    keywords: [
      'privacy', 'publish', 'public', 'revoke', 'share explore', 'selected photos', 'consent', 'private',
      'quyền riêng tư', 'công khai', 'ẩn ảnh', 'thu hồi', 'đăng lên explore',
    ],
  },
  {
    id: 'kb-explore-fork-remix',
    category: 'PRIVACY_EXPLORE',
    title: 'How to Explore real trips & 1-Tap Fork & Remix with AI',
    titleVi: 'Cách khám phá lịch trình thực tế & Sao chép bằng AI chỉ với 1 chạm',
    summary: 'Browse verified traveler trips, filter by city/pace, save favorites, and clone into your own Private Plan.',
    summaryVi: 'Duyệt các hành trình đã xác thực từ cộng đồng, lọc theo thành phố/nhịp độ, lưu yêu thích và sao chép thành chuyến đi riêng.',
    answer:
      'Open the Explore tab (center N icon) to browse real itineraries published by verified Nomadix travelers. Filter by City or Pace, Like or Save trips to your Saved tab, and tap "Fork & Remix with AI" to clone the itinerary into your own PRIVATE Plan remixed for your personal dates.',
    answerVi:
      'Mở mục Khám phá (biểu tượng chữ N ở thanh điều hướng) để xem các hành trình thật do du khách Nomadix chia sẻ. Lọc theo Thành phố hoặc Nhịp độ, thả Tim hoặc Lưu bài viết, rồi chạm "Dùng & biến tấu với AI" để sao chép thành lịch trình RIÊNG TƯ theo ngày đi của bạn.',
    steps: [
      'Open the Explore tab and use Search, Pace chips, or City pills to find trips.',
      'Tap the Heart or Bookmark icon to Like/Save (authors earn XP automatically).',
      'Tap "Fork & Remix with AI" to copy the plan privately into your Plan tab.',
    ],
    stepsVi: [
      'Mở mục Khám phá và dùng thanh tìm kiếm, bộ lọc Nhịp độ hoặc Thành phố để chọn chuyến đi phù hợp.',
      'Chạm biểu tượng Tim hoặc Lưu để lưu vào Hồ sơ (tác giả tự động nhận điểm kinh nghiệm).',
      'Chạm "Dùng lịch trình này với AI" để sao chép về mục Lịch trình của bạn ở chế độ riêng tư.',
    ],
    keywords: [
      'explore', 'blueprint', 'fork', 'remix', 'clone', 'save trip', 'saved',
      'khám phá', 'sao chép lịch trình', 'lưu bài', 'dùng lịch trình này',
    ],
  },
  {
    id: 'kb-report-fake-content',
    category: 'PRIVACY_EXPLORE',
    title: 'How to report fake locations, scams, or offensive photos on Explore',
    titleVi: 'Cách báo cáo địa điểm giả, lừa đảo hoặc ảnh không phù hợp trên Khám phá',
    summary: 'Tap the 3-dots (⋯) menu on any public Explore card to file a moderation report & tracked safety ticket.',
    summaryVi: 'Chạm biểu tượng 3 chấm (⋯) trên thẻ bài đăng công khai để gửi báo cáo kiểm duyệt và theo dõi kết quả xử lý.',
    answer:
      'On any public trip card in Explore, tap the three-dots (⋯) icon in the top-right corner of the card header. Select a reason — including "Fake or Non-Existent Location" or "Offensive or Inappropriate Photo / Content" — add optional details, and submit. Nomadix hides the post immediately, logs it in the Moderation Queue, and creates a tracked CONTENT_REPORT ticket so you get notified once reviewed.',
    answerVi:
      'Trên bất kỳ thẻ hành trình công khai nào ở mục Khám phá, chạm biểu tượng ba chấm (⋯) ở góc trên bên phải. Chọn lý do (như "Địa điểm giả / không có thật" hoặc "Hình ảnh / nội dung phản cảm"), nhập mô tả nếu cần và gửi báo cáo. Hệ thống sẽ ẩn bài đăng ngay, đưa vào hàng đợi kiểm duyệt và tạo phiếu theo dõi để gửi thông báo khi xử lý xong.',
    steps: [
      'Tap the ⋯ (three-dots) button on the offending Explore card.',
      'Choose the reason (e.g., Fake Location, Offensive Photo/Content, Scam, Harassment).',
      'Tap "Submit Safety Report" — your ticket number appears immediately and updates arrive via Notifications.',
    ],
    stepsVi: [
      'Chạm nút ⋯ (ba chấm) trên thẻ bài đăng vi phạm ở mục Khám phá.',
      'Chọn lý do báo cáo (Địa điểm giả, Ảnh phản cảm, Lừa đảo, Quấy rối...).',
      'Chạm "Gửi báo cáo an toàn" — mã phiếu theo dõi sẽ hiện ngay và kết quả được gửi qua Thông báo.',
    ],
    keywords: [
      'report', 'fake location', 'offensive', 'inappropriate', 'scam', 'three dots', 'moderation', 'block',
      'báo cáo', 'địa điểm giả', 'phản cảm', 'hình ảnh không hợp lệ', 'lừa đảo', 'dấu 3 chấm',
    ],
  },

  // ── 6. PROFILE, GAMIFICATION & LEVELS (GAMIFICATION) ────────────────────────
  {
    id: 'kb-xp-levels-frames',
    category: 'GAMIFICATION',
    title: 'How Explorer XP, Levels (Lv.1–Lv.5) & Avatar Frames work',
    titleVi: 'Điểm kinh nghiệm (XP), Cấp độ (Lv.1–Lv.5) và Khung ảnh đại diện hoạt động ra sao?',
    summary: 'Earn real XP from trips & verified sharing to unlock prestige avatar rings and Level Milestone cards.',
    summaryVi: 'Tích lũy điểm XP từ chuyến đi thực tế và chia sẻ lịch trình để mở khóa khung viền cấp độ và cột mốc danh hiệu.',
    answer:
      'Nomadix awards Explorer XP for real travel milestones (with strict anti-farm protection so each action counts once per trip):\n• Publish a verified trip to Explore: +150 XP\n• Receive a Like (+20 XP), Save (+30 XP), or Fork (+50 XP) on your public trip\n• Complete cultural check-ins & real trips.\nAs your XP grows from Lv.1 to Lv.5, you unlock glowing Avatar Level Frames (Emerald, Sapphire, Amethyst, Gold) and collectible Level Milestone badges.',
    answerVi:
      'Nomadix thưởng điểm kinh nghiệm cho các cột mốc du lịch có thật (có cơ chế chống gian lận điểm, mỗi hành động tính 1 lần cho từng chuyến đi):\n• Chia sẻ hành trình đã xác thực lên Khám phá: +150 XP\n• Nhận Lượt thích (+20 XP), Lượt lưu (+30 XP) hoặc Lượt sao chép (+50 XP)\n• Hoàn thành điểm dừng và tải ảnh check-in thực tế.\nKhi nâng cấp từ Lv.1 đến Lv.5, bạn mở khóa các khung viền ảnh đại diện phát sáng (Ngọc lục bảo, Lam bảo, Thạch anh tím, Vàng ròng) và thẻ cột mốc thành tựu.',
    steps: [
      'Check your live Level, XP progress bar, and Frame on the Profile tab.',
      'Share real completed trips or check in with real stop photos to level up.',
    ],
    stepsVi: [
      'Xem cấp độ hiện tại, thanh tiến trình XP và khung đại diện trong mục Hồ sơ.',
      'Hoàn thành chuyến đi thực tế và chia sẻ hành trình hữu ích để tăng cấp.',
    ],
    keywords: [
      'xp', 'level', 'frame', 'avatar ring', 'rank', 'milestone', 'pathfinder',
      'kinh nghiệm', 'cấp độ', 'khung avatar', 'lên cấp', 'tăng xp',
    ],
  },
  {
    id: 'kb-city-stamps-public-profile',
    category: 'GAMIFICATION',
    title: 'Verified City Stamps & Viewing Public Traveler Profiles (No Email Shared)',
    titleVi: 'Dấu ấn thành phố xác thực & Xem hồ sơ du khách công khai (Bảo mật email)',
    summary: 'Unlock City Stamps with real stop photos and tap any traveler avatar to view their public achievements.',
    summaryVi: 'Mở khóa huy hiệu thành phố bằng ảnh check-in thực tế và chạm vào ảnh đại diện để xem thành tựu công khai mà không lộ email.',
    answer:
      'Uploading real stop check-in photos during a trip automatically unlocks that destination\'s Verified City Stamp card (e.g., Da Nang Explorer) in your Achievements & City Stamps showcase. You can tap any traveler\'s avatar across Explore, Squad Manage, or Chat to view their Public Traveler Profile (Level Frame, XP, Trips/Check-ins/Badges & Achievements) — personal emails and phone numbers are NEVER exposed.',
    answerVi:
      'Tải ảnh check-in thực tế tại điểm dừng sẽ tự động mở khóa huy hiệu Thành phố xác thực (ví dụ: Nhà thám hiểm Đà Nẵng) trong bộ sưu tập Thành tựu của bạn. Bạn có thể chạm vào ảnh đại diện của bất kỳ du khách nào tại Khám phá, Quản lý nhóm hoặc Trò chuyện để xem Hồ sơ công khai (Khung cấp độ, XP, số chuyến đi, check-in và huy hiệu) — email và số điện thoại cá nhân tuyệt đối không bị hiển thị.',
    steps: [
      'Attach at least 1 real check-in photo to a stop in a city to unlock its Verified City Stamp.',
      'Tap any person\'s avatar on Explore, Plan Manage, or Chat to inspect their public profile card safely.',
    ],
    stepsVi: [
      'Đính kèm ít nhất 1 ảnh check-in thực tế tại một thành phố để mở khóa Dấu ấn thành phố xác thực.',
      'Chạm vào ảnh đại diện của du khách bất kỳ tại Khám phá, Quản lý nhóm hoặc Trò chuyện để xem thành tựu an toàn.',
    ],
    keywords: [
      'badge', 'achievement', 'city stamp', 'public profile', 'email hidden', 'tap avatar',
      'huy hiệu', 'thành tựu', 'hồ sơ cá nhân', 'ấn vào avatar', 'ẩn email',
    ],
  },

  // ── 7. ACCOUNT, SECURITY & NOTIFICATIONS (ACCOUNT) ──────────────────────────
  {
    id: 'kb-forgot-password-otp',
    category: 'ACCOUNT',
    title: 'How to reset your password using Phone Number OTP (+84)',
    titleVi: 'Cách đặt lại mật khẩu bằng mã OTP qua số điện thoại (+84)',
    summary: 'Recover your account via country-code phone lookup, 6-digit OTP verification, and session revocation.',
    summaryVi: 'Khôi phục tài khoản qua mã quốc gia, xác thực mã OTP 6 chữ số và tự động đăng xuất các phiên cũ.',
    answer:
      'On the Login screen, tap "Forgot Password?". Select your country dial code (e.g., +84 Vietnam), enter your registered phone number, verify the 6-digit OTP code, and set a strong new password. All previous login sessions are automatically revoked for safety.',
    answerVi:
      'Tại màn hình Đăng nhập, chạm "Quên mật khẩu?". Chọn mã vùng quốc gia (ví dụ: +84 Việt Nam), nhập số điện thoại đã đăng ký, xác thực mã OTP 6 chữ số và thiết lập mật khẩu mới. Toàn bộ phiên đăng nhập cũ sẽ tự động bị thu hồi để bảo vệ tài khoản.',
    steps: [
      'Tap "Forgot Password?" on the Login screen.',
      'Pick your country flag/code and enter your registered phone number.',
      'Enter the 6-digit OTP code and create your new password.',
    ],
    stepsVi: [
      'Chạm "Quên mật khẩu?" ngay trên màn hình Đăng nhập.',
      'Chọn quốc kỳ / mã vùng và nhập số điện thoại đã đăng ký.',
      'Nhập mã OTP 6 chữ số và tạo mật khẩu mới đủ mạnh.',
    ],
    keywords: [
      'password', 'forgot password', 'reset', 'otp', 'phone', 'login', 'google oauth', 'sign in',
      'quên mật khẩu', 'đặt lại mật khẩu', 'mã otp', 'đăng nhập', 'số điện thoại',
    ],
  },
  {
    id: 'kb-notifications-alerts',
    category: 'ACCOUNT',
    title: 'How Real-Time Notifications work (Chat, Flights, Hotels, Plans & Support)',
    titleVi: 'Hệ thống thông báo thời gian thực hoạt động như thế nào?',
    summary: 'Instant floating alerts + persistent Notification Center for every important event.',
    summaryVi: 'Biểu ngữ nổi tức thì kèm hộp thư Chuông lưu trữ đầy đủ thông báo tin nhắn, đặt vé, lịch trình và hỗ trợ.',
    answer:
      'Nomadix delivers instant real-time notifications (both a floating top banner toast and persistent inbox under the Home Bell icon) for:\n• New Squad Chat & Direct Messages\n• Flight confirmations, changes & refunds\n• Hotel reservation vouchers\n• Squad Plan invitations & member joins\n• Support Ticket & Safety Report replies from our team.',
    answerVi:
      'Nomadix gửi thông báo tức thì theo thời gian thực (vừa hiện biểu ngữ nổi phía trên vừa lưu tại biểu tượng Chuông) cho mọi sự kiện quan trọng:\n• Tin nhắn nhóm và tin nhắn mới\n• Xác nhận đặt vé, đổi giờ bay và duyệt hoàn tiền\n• Phiếu đặt phòng khách sạn\n• Lời mời tham gia lịch trình nhóm\n• Phản hồi phiếu hỗ trợ và báo cáo vi phạm từ đội ngũ kiểm duyệt.',
    steps: [
      'Tap the Bell icon in the top-right of Explore (red badge shows unread count) or tap any live toast banner.',
      'Tap an alert to mark it read, or tap "Mark all as read" to clear the badge.',
    ],
    stepsVi: [
      'Chạm biểu tượng Chuông ở góc trên phải mục Khám phá hoặc chạm trực tiếp vào biểu ngữ nổi.',
      'Chạm từng thông báo để đánh dấu đã đọc, hoặc bấm "Đánh dấu tất cả đã đọc".',
    ],
    keywords: [
      'notification', 'alert', 'bell', 'unread', 'banner', 'push',
      'thông báo', 'chuông', 'tin nhắn mới', 'không thấy thông báo',
    ],
  },
  {
    id: 'kb-currency-weather',
    category: 'ACCOUNT',
    title: 'Using Live Currency Converter & Destination Weather Forecast',
    titleVi: 'Sử dụng quy đổi tiền tệ trực tiếp & Dự báo thời tiết điểm đến',
    summary: 'Real-time VND/USD/EUR/JPY rates and Open-Meteo destination forecasts.',
    summaryVi: 'Tỷ giá quy đổi nhiều loại tiền tệ theo thời gian thực và dự báo thời tiết điểm đến tích hợp trong AI Lập lịch trình.',
    answer:
      'Nomadix includes a live currency converter supporting 12+ currencies (VND, USD, EUR, JPY, SGD, THB, KRW, etc.) and live Open-Meteo weather forecasts integrated directly into your AI Trip Planner so rainy days automatically prioritize indoor venues.',
    answerVi:
      'Nomadix tích hợp bộ quy đổi tỷ giá theo thời gian thực hỗ trợ hơn 12 loại tiền tệ (VND, USD, EUR, JPY, SGD, THB, KRW...) và dữ liệu dự báo thời tiết Open-Meteo đưa thẳng vào AI Lập lịch trình để ưu tiên điểm tham quan trong nhà khi trời mưa.',
    steps: [
      'Switch preferred display currency under Profile → App Settings.',
      'Weather forecasts are automatically factored in whenever you create a new AI Plan.',
    ],
    stepsVi: [
      'Chọn đơn vị tiền tệ hiển thị ưa thích tại Hồ sơ → Cài đặt ứng dụng.',
      'Dự báo thời tiết được tự động xét đến mỗi khi bạn tạo lịch trình AI mới.',
    ],
    keywords: [
      'currency', 'exchange rate', 'vnd', 'usd', 'weather', 'forecast',
      'tỷ giá', 'đổi tiền', 'thời tiết', 'dự báo mưa',
    ],
  },
  {
    id: 'kb-trust-safety-sanctions',
    category: 'ACCOUNT',
    title: 'Trust & Safety Guidelines and Account Restrictions (SOCIAL_BAN vs ACCOUNT_BAN)',
    titleVi: 'Quy tắc an toàn cộng đồng & Phân cấp hạn chế tài khoản',
    summary: 'How tiered moderation protects paid bookings while enforcing community safety.',
    summaryVi: 'Cơ chế kiểm duyệt phân tầng giúp bảo vệ toàn vẹn vé và đặt phòng đã thanh toán của bạn.',
    answer:
      'Nomadix uses tiered Trust & Safety enforcement:\n• SOCIAL_BAN: Restricts public sharing and messaging for community violations while keeping your paid Flight Tickets, Hotel Bookings, and Private Plans 100% accessible.\n• ACCOUNT_BAN: Applied only for severe fraud, threats, or illegal abuse, suspending full account access.\nIf you believe a restriction was applied in error, escalate to a Live Specialist via the AI Assistant.',
    answerVi:
      'Nomadix áp dụng cơ chế An toàn & Kiểm duyệt phân tầng:\n• Hạn chế tương tác xã hội: Tạm khóa chia sẻ công khai và nhắn tin cộng đồng khi vi phạm nhẹ, nhưng vẫn bảo toàn 100% quyền truy cập Vé máy bay, Đặt phòng khách sạn đã thanh toán và Lịch trình riêng tư.\n• Khóa toàn bộ tài khoản: Chỉ áp dụng với hành vi gian lận nghiêm trọng hoặc xâm phạm pháp luật.\nNếu bạn cho rằng tài khoản bị hạn chế nhầm, hãy mở Trợ lý AI hỗ trợ để gửi khiếu nại trực tiếp tới chuyên viên.',
    steps: [
      'Review our Legal & Privacy Policy under Profile → Legal & Privacy.',
      'Use the AI Support Assistant to submit an appeal if your account was restricted.',
    ],
    stepsVi: [
      'Xem quy định chi tiết tại Hồ sơ → Pháp lý & Riêng tư.',
      'Dùng Trợ lý AI Hỗ trợ để gửi yêu cầu xem xét lại nếu tài khoản bị hạn chế.',
    ],
    keywords: [
      'ban', 'suspended', 'restricted', 'blocked', 'appeal', 'policy', 'terms', 'safety',
      'khóa tài khoản', 'bị chặn', 'khiếu nại', 'vi phạm', 'quy định',
    ],
  },
];

function normalizeText(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function localizeKbCategory(category, language = 'en') {
  if (!category) return category;
  const isVi = String(language || 'en').toLowerCase() === 'vi';
  return {
    id: category.id,
    label: isVi ? category.labelVi || category.label : category.label,
    icon: category.icon,
    description: isVi ? category.descriptionVi || category.description : category.description,
  };
}

function localizeKbArticle(article, language = 'en') {
  if (!article) return article;
  const isVi = String(language || 'en').toLowerCase() === 'vi';
  const catEntry = KB_CATEGORIES.find((c) => c.id === article.category);
  const categoryLabel = catEntry
    ? isVi
      ? catEntry.labelVi || catEntry.label
      : catEntry.label
    : article.category;
  return {
    ...article,
    categoryLabel,
    title: isVi ? article.titleVi || article.title : article.title,
    summary: isVi ? article.summaryVi || article.summary : article.summary,
    answer: isVi ? article.answerVi || article.answer : article.answer,
    steps:
      isVi && Array.isArray(article.stepsVi) && article.stepsVi.length > 0
        ? article.stepsVi
        : article.steps,
  };
}

function searchKnowledgeBase(query = '', { category = 'ALL', limit = 4 } = {}) {
  const cleanCat = String(category || 'ALL').toUpperCase();
  const pool =
    cleanCat !== 'ALL'
      ? KB_ARTICLES.filter((a) => a.category === cleanCat)
      : KB_ARTICLES;

  const qNorm = normalizeText(query);
  if (!qNorm) {
    return pool.slice(0, limit).map((a) => ({ ...a, score: 1 }));
  }

  const tokens = qNorm.split(' ').filter((t) => t.length >= 2);
  const scored = pool
    .map((article) => {
      const titleNorm = normalizeText(`${article.title} ${article.titleVi || ''}`);
      const summaryNorm = normalizeText(`${article.summary} ${article.summaryVi || ''}`);
      const answerNorm = normalizeText(`${article.answer} ${article.answerVi || ''}`);
      const kwNorms = (article.keywords || []).map(normalizeText);

      let score = 0;

      // Exact phrase boosts
      if (titleNorm.includes(qNorm)) score += 12;
      for (const kw of kwNorms) {
        if (!kw) continue;
        if (qNorm.includes(kw)) {
          score += kw.includes(' ') ? 9 : 5;
        } else if (kw.includes(qNorm) && qNorm.length >= 3) {
          score += 5;
        }
      }

      // Token-level overlap
      for (const tok of tokens) {
        if (titleNorm.includes(tok)) score += 3;
        if (kwNorms.some((kw) => kw.includes(tok))) score += 3;
        if (summaryNorm.includes(tok)) score += 1.5;
        if (answerNorm.includes(tok)) score += 0.8;
      }

      return { ...article, score };
    })
    .filter((item) => item.score >= 3)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  return scored;
}

const URGENT_HUMAN_PATTERNS = [
  /charged\s*twice|double\s*charg|bi\s*tru\s*tien\s*2\s*lan|tru\s*tien\s*hai\s*lan|unauthorized\s*charge|mat\s*tien/i,
  /airline\s*cancel|flight\s*cancel|chuyen\s*bay\s*bi\s*huy|stranded|mac\s*ket|emergency|khan\s*cap/i,
  /urgent\s*refund|refund\s*failed|hoan\s*tien\s*that\s*bai|chua\s*nhan\s*duoc\s*tien\s*hoan|dispute/i,
  /account\s*(locked|hacked|suspended|banned)|bi\s*hack|bi\s*khoa\s*tai\s*khoan|cannot\s*access\s*paid\s*ticket/i,
  /speak\s*to\s*(a\s*)?(human|agent|specialist)|talk\s*to\s*(a\s*)?(human|agent)|gap\s*nhan\s*vien|tu\s*van\s*truc\s*tiep/i,
];

function detectUrgentEscalationIntent(message = '', bookingRef = null) {
  const norm = normalizeText(message);
  const raw = String(message || '');
  const hasBookingRef = Boolean(
    bookingRef || /\b(PNR|VN|VJ|QH|HTL)[-\s]?[A-Z0-9]{4,}\b/i.test(raw)
  );

  if (/charged\s*twice|double\s*charg|bi\s*tru\s*tien|tru\s*tien\s*2\s*lan|unauthorized/i.test(norm)) {
    return { needsHuman: true, reason: 'PAYMENT_DISPUTE', category: 'REFUND_REQUEST', priority: 'URGENT' };
  }
  if (/airline\s*cancel|flight\s*cancel|bi\s*huy|stranded|mac\s*ket|emergency|khan\s*cap/i.test(norm)) {
    return { needsHuman: true, reason: 'BOOKING_EMERGENCY', category: 'FLIGHT_BOOKING', priority: 'URGENT' };
  }
  if (/urgent\s*refund|refund\s*failed|chua\s*nhan\s*duoc\s*tien\s*hoan|dispute/i.test(norm) || (hasBookingRef && /refund|hoan\s*tien|cancel|huy/i.test(norm))) {
    return { needsHuman: true, reason: 'REFUND_DISPUTE', category: 'REFUND_REQUEST', priority: 'HIGH' };
  }
  if (/account\s*(locked|hacked|suspended|banned)|bi\s*hack|bi\s*khoa/i.test(norm)) {
    return { needsHuman: true, reason: 'ACCOUNT_LOCK', category: 'ACCOUNT_ACCESS', priority: 'HIGH' };
  }
  if (URGENT_HUMAN_PATTERNS.some((re) => re.test(norm))) {
    return { needsHuman: true, reason: 'HUMAN_REQUESTED', category: 'GENERAL', priority: 'MEDIUM' };
  }
  return { needsHuman: false, reason: null, category: null, priority: 'MEDIUM' };
}

function isVietnameseText(str = '') {
  return /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(
    String(str)
  ) || /\b(lam sao|cach|khong|duoc|toi|giup|ho tro|ve may bay|khach san|chia tien|moi ban|huy|hoan)\b/i.test(
    normalizeText(str)
  );
}

module.exports = {
  KB_CATEGORIES,
  KB_ARTICLES,
  localizeKbCategory,
  localizeKbArticle,
  searchKnowledgeBase,
  detectUrgentEscalationIntent,
  isVietnameseText,
};
