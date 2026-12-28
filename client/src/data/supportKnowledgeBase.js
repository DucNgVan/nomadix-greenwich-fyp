/**
 * Offline-first mirror of the official Nomadix Help Center Knowledge Base (7 Categories · 21 Guides)
 * with complete English and Vietnamese support. Automatically refreshed via GET /api/v1/support/kb.
 */

export const SUPPORT_KB_CATEGORIES = [
  { id: 'BOOKING', label: 'Flights & Hotels', labelVi: 'Chuyến bay & Khách sạn', icon: 'plane' },
  { id: 'PLANNER', label: 'AI Planner', labelVi: 'AI Lập lịch trình', icon: 'sparkles' },
  { id: 'SQUAD', label: 'Squad & Roles', labelVi: 'Nhóm & Phân quyền', icon: 'users' },
  { id: 'EXPENSES', label: 'Bill Split', labelVi: 'Chia hóa đơn', icon: 'wallet' },
  { id: 'PRIVACY_EXPLORE', label: 'Explore & Privacy', labelVi: 'Khám phá & Riêng tư', icon: 'shield-check' },
  { id: 'GAMIFICATION', label: 'Levels & Badges', labelVi: 'Cấp độ & Huy hiệu', icon: 'award' },
  { id: 'ACCOUNT', label: 'Account & Alerts', labelVi: 'Tài khoản & Thông báo', icon: 'settings' },
];

export const SUPPORT_KB_ARTICLES = [
  {
    id: 'kb-flight-change-refund',
    legacyFaqId: 'faq-1',
    category: 'BOOKING',
    title: 'How do I change or refund my flight ticket?',
    titleVi: 'Làm thế nào để đổi hoặc hoàn vé máy bay?',
    summary: 'Self-service fare rules, flight rescheduling, and cancellation refunds via My Tickets.',
    summaryVi: 'Tự tra cứu điều kiện giá vé, đổi chuyến bay hoặc yêu cầu hoàn tiền trong mục Vé của tôi.',
    answer:
      'Open Profile -> My Tickets (or Ticket Support & Refunds Center). Select your PNR to view real-time airline fare rules, reschedule your flight, or request a refund. Eligible requests create a tracked Refund ticket and alert you via Notifications.',
    answerVi:
      'Mở Hồ sơ -> Vé của tôi (hoặc Trung tâm Hỗ trợ & Hoàn vé). Chọn mã đặt chỗ của bạn để xem điều kiện vé theo thời gian thực, đổi giờ bay hoặc gửi yêu cầu hoàn tiền. Các yêu cầu hợp lệ sẽ tạo phiếu theo dõi hoàn tiền và gửi thông báo khi được xử lý.',
    steps: [
      'Open Profile -> My Tickets and select your confirmed flight.',
      'Tap "Ticket Support & Refunds" and pick Refund or Change Flight.',
      'Review real-time airline fees and net refund estimate before confirming.',
    ],
    stepsVi: [
      'Mở Hồ sơ -> Vé của tôi và chọn vé máy bay đã xác nhận.',
      'Chạm "Hỗ trợ & Hoàn vé" rồi chọn Hoàn tiền hoặc Đổi chuyến bay.',
      'Kiểm tra phí hãng bay và số tiền hoàn ước tính theo thời gian thực trước khi xác nhận.',
    ],
    keywords: ['flight', 'ticket', 'refund', 'cancel', 'reschedule', 'pnr', 'duffel', 've may bay', 'hoan ve', 'doi ve'],
  },
  {
    id: 'kb-flight-booking-pnr',
    category: 'BOOKING',
    title: 'How to search flights, pick seats & view your Boarding Pass',
    titleVi: 'Cách tìm chuyến bay, chọn ghế và xem thẻ lên tàu bay',
    summary: 'Search Vietnam & global flights, pick seats/baggage, and access your barcode Boarding Pass.',
    summaryVi: 'Tìm đường bay nội địa & quốc tế, chọn ghế ngồi, hành lý và mở thẻ lên tàu bay điện tử.',
    answer:
      'Use the Flights tab to search routes, filter by Direct Only or lowest fare, select seats & baggage, and check out. Your PNR and digital Boarding Pass appear immediately in Profile -> My Tickets with an instant FLIGHT notification.',
    answerVi:
      'Dùng mục Chuyến bay để tìm đường bay, lọc theo Bay thẳng hoặc giá tốt nhất, chọn ghế ngồi và hành lý rồi thanh toán. Mã đặt chỗ và thẻ lên tàu bay điện tử sẽ xuất hiện ngay trong Hồ sơ -> Vé của tôi kèm thông báo tức thì.',
    steps: [
      'Open Flights tab, pick Origin, Destination, and Departure Date.',
      'Filter by Direct Flights or Max Price, then choose your seat and baggage.',
      'Access your PNR and barcode Boarding Pass anytime under Profile -> My Tickets.',
    ],
    stepsVi: [
      'Mở mục Chuyến bay, chọn Điểm đi, Điểm đến và Ngày khởi hành.',
      'Lọc theo Bay thẳng hoặc Giá tối đa, sau đó chọn ghế ngồi và hành lý.',
      'Xem mã đặt chỗ và mã vạch thẻ lên tàu bay bất cứ lúc nào tại Hồ sơ -> Vé của tôi.',
    ],
    keywords: ['book flight', 'boarding pass', 'seat', 'baggage', 'dat ve', 'chon ghe'],
  },
  {
    id: 'kb-hotel-cancel-policy',
    legacyFaqId: 'faq-2',
    category: 'BOOKING',
    title: 'Can I cancel my hotel reservation or modify check-in dates?',
    titleVi: 'Tôi có thể hủy đặt phòng khách sạn hoặc đổi ngày nhận phòng không?',
    summary: 'Free cancellation deadlines, hotel vouchers (HTL-...), and early check-in requests.',
    summaryVi: 'Thời hạn hủy phòng miễn phí, tra cứu phiếu nhận phòng (HTL-...) và yêu cầu nhận phòng sớm.',
    answer:
      'Cancellation rules depend on the rate chosen. Rooms with "Free Cancellation" can be cancelled in Profile -> My Bookings up to 24 hours before check-in for a 100% refund. For non-refundable edits or early check-in, attach your HTL voucher to a support request.',
    answerVi:
      'Quy định hủy phòng tùy thuộc vào gói giá bạn chọn. Các phòng có nhãn "Hủy miễn phí" có thể hủy trực tiếp trong Hồ sơ -> Đặt phòng của tôi trước giờ nhận phòng 24 giờ để hoàn tiền 100%. Với phòng không hoàn hủy hoặc cần nhận phòng sớm, hãy đính kèm mã phiếu HTL vào yêu cầu hỗ trợ.',
    steps: [
      'Open Profile -> My Bookings and open your HTL voucher.',
      'Check the rate cancellation window before cancelling.',
      'Attach your HTL voucher code in Support if you need property-approved date adjustments.',
    ],
    stepsVi: [
      'Mở Hồ sơ -> Đặt phòng của tôi và mở phiếu nhận phòng HTL của bạn.',
      'Kiểm tra hạn chót hủy miễn phí trước khi xác nhận hủy.',
      'Đính kèm mã phiếu HTL trong mục Hỗ trợ nếu cần điều chỉnh ngày hoặc nhận phòng sớm.',
    ],
    keywords: ['hotel', 'reservation', 'cancel hotel', 'voucher', 'check-in', 'khach san', 'huy phong'],
  },
  {
    id: 'kb-ai-multi-agent-planner',
    category: 'PLANNER',
    title: 'How does the 5-Agent AI Trip Planner work?',
    titleVi: 'AI Lập lịch trình 5 Tác tử hoạt động như thế nào?',
    summary: 'Scout, Weather, Budget, Synthesizer & Critic agents build balanced, rain-aware closed-loop trips.',
    summaryVi: 'Các tác tử Khám phá, Thời tiết, Ngân sách, Tổng hợp & Kiểm định tạo lịch trình khép kín và tránh mưa.',
    answer:
      'Tap Plan -> + New Plan to start the 5-step Trip Wizard. Nomadix coordinates 5 specialized AI agents in parallel to discover real destinations, adapt indoor stops for live rain forecasts, respect your budget, balance stops evenly across days, and anchor each day as a closed loop from your Hotel or City Center.',
    answerVi:
      'Chạm Lịch trình -> + Tạo kế hoạch mới để mở trình hướng dẫn 5 bước. Nomadix điều phối song song 5 tác tử AI để tìm địa điểm có thật, ưu tiên điểm trong nhà khi có dự báo mưa, cân đối ngân sách, phân bổ đều từng ngày và khép kín lộ trình từ Khách sạn hoặc Trung tâm thành phố.',
    steps: [
      'Open Plan tab and tap "+ New Plan".',
      'Set destination city, dates, optional custom trip title, and hotel stay (or Skip for City Center).',
      'Choose Trip Pace (Relaxed 2-3/day, Balanced 3-4/day, Packed 5-6/day) and optional fixed Anchor Points.',
    ],
    stepsVi: [
      'Mở mục Lịch trình và chạm "+ Tạo kế hoạch mới".',
      'Nhập thành phố điểm đến, ngày đi/về, tên chuyến đi và nơi lưu trú (hoặc bỏ qua để dùng Trung tâm thành phố).',
      'Chọn nhịp độ (Thư giãn, Cân bằng hoặc Khám phá dày) và các điểm hẹn cố định nếu muốn.',
    ],
    keywords: ['ai planner', 'multi-agent', 'pace', 'anchor', 'weather', 'create trip', 'tao plan', 'lich trinh'],
  },
  {
    id: 'kb-direct-stop-edit',
    category: 'PLANNER',
    title: 'How to swap, move, add, or optimize stops directly in your Plan',
    titleVi: 'Cách đổi, chuyển ngày, thêm hoặc tối ưu điểm dừng ngay trong lịch trình',
    summary: 'Cross-Day Swap, Move & Drop, Swap New Spot, and 1-tap Undo with instant Mapbox recalculation.',
    summaryVi: 'Hoán đổi liên ngày, chuyển ngày, thay điểm mới và hoàn tác 1 chạm với bản đồ tự động tính lại tuyến đường.',
    answer:
      'Inside Plan Details -> Itinerary, tap "Swap" on any stop card to replace it immediately. Picking a venue already scheduled on another day automatically offers Cross-Day Swap or Move & Drop with zero duplicates and recalculates road routes & transit times in under 50ms.',
    answerVi:
      'Trong Chi tiết lịch trình -> Lộ trình, chạm "Đổi điểm" trên thẻ điểm dừng bất kỳ để thay thế ngay. Nếu địa điểm chọn đã nằm ở ngày khác, hệ thống tự động gợi ý Hoán đổi liên ngày hoặc Chuyển ngày mà không trùng lặp và cập nhật ngay tuyến đường cùng thời gian di chuyển.',
    steps: [
      'Open your trip -> Itinerary tab (OWNER or EDITOR role required).',
      'Tap "Swap" on any stop card or "+ Add Stop" to insert a new destination.',
      'Use the Undo bar right away if you want to revert your latest change.',
    ],
    stepsVi: [
      'Mở chuyến đi -> mục Lộ trình (cần quyền Trưởng nhóm).',
      'Chạm "Đổi điểm" trên thẻ điểm dừng bất kỳ hoặc "+ Thêm điểm" để chèn điểm đến mới.',
      'Dùng thanh Hoàn tác ngay sau khi sửa nếu muốn quay lại trạng thái trước đó.',
    ],
    keywords: ['swap stop', 'edit stop', 'move stop', 'undo', 'map', 'doi dia diem', 'trao diem'],
  },
  {
    id: 'kb-plan-active-history-rename',
    category: 'PLANNER',
    title: 'How to rename, delete, or view Completed plans in History',
    titleVi: 'Cách đổi tên, xóa hoặc xem các lịch trình đã hoàn thành trong Lịch sử',
    summary: 'Active vs History split, custom trip titles, and Owner-only plan deletion.',
    summaryVi: 'Phân tách mục Đang diễn ra và Lịch sử, đổi tên chuyến đi và quyền xóa của Trưởng nhóm.',
    answer:
      'Active trips live under the "Active" pill while 100% completed trips automatically move to "History". Owners and Editors can rename any plan via the Edit button; only the Trip Owner can delete a plan permanently.',
    answerVi:
      'Các chuyến đi đang thực hiện nằm ở mục "Đang diễn ra", còn chuyến đi hoàn thành 100% sẽ tự động chuyển sang "Lịch sử". Trưởng nhóm có thể đổi tên lịch trình qua biểu tượng chỉnh sửa hoặc xóa vĩnh viễn khi không còn cần dùng.',
    steps: [
      'Switch between "Active" and "History" tabs on the Plan Hub.',
      'Tap the Edit button on a plan card or trip header to rename (OWNER/EDITOR).',
      'Tap Trash and confirm to delete a plan permanently (OWNER only).',
    ],
    stepsVi: [
      'Chuyển qua lại giữa mục "Đang diễn ra" và "Lịch sử" trên trang Lịch trình.',
      'Chạm nút Chỉnh sửa trên thẻ hoặc tiêu đề chuyến đi để đổi tên.',
      'Chạm Thùng rác và xác nhận để xóa vĩnh viễn (chỉ dành cho Trưởng nhóm).',
    ],
    keywords: ['rename plan', 'delete plan', 'history', 'completed', 'doi ten plan', 'xoa plan'],
  },
  {
    id: 'kb-squad-invite-join',
    category: 'SQUAD',
    title: 'How to invite friends to a Plan or join using an Invite Code',
    titleVi: 'Cách mời bạn bè vào lịch trình hoặc tham gia bằng mã mời',
    summary: 'Invite registered travelers by email or share nomadix.app/join/... invite codes.',
    summaryVi: 'Mời thành viên đã đăng ký qua email hoặc chia sẻ mã mời tham gia chuyến đi.',
    answer:
      'Open Plan Details -> Manage tab -> Invite. Search or enter a registered traveler\'s email and pick EDITOR or VIEWER. They get an instant real-time notification and see a Pending Squad Invitation card on their Plan Hub, or they can tap "Join" and paste the trip\'s Invite Code.',
    answerVi:
      'Mở Chi tiết lịch trình -> mục Quản lý -> Mời thành viên. Tìm hoặc nhập email người dùng đã đăng ký để gửi lời mời. Người được mời sẽ nhận thông báo tức thì và thấy thẻ Lời mời đang chờ trên trang Lịch trình, hoặc chạm "Tham gia" và dán mã mời.',
    steps: [
      'Open Plan Details -> Manage tab and tap "+ Invite".',
      'Select a registered user by email and pick EDITOR or VIEWER role.',
      'Alternatively share the Invite Code (nomadix.app/join/nx...) for 1-tap Join on Plan Hub.',
    ],
    stepsVi: [
      'Mở Chi tiết lịch trình -> mục Quản lý và chạm "+ Mời thành viên".',
      'Chọn người dùng đã đăng ký theo email để gửi lời mời vào nhóm.',
      'Hoặc chia sẻ Mã mời để bạn bè tham gia nhanh chỉ với 1 chạm trên trang Lịch trình.',
    ],
    keywords: ['invite', 'squad', 'join code', 'pending invitation', 'add member', 'moi ban', 'them nguoi', 'ma moi'],
  },
  {
    id: 'kb-squad-roles',
    category: 'SQUAD',
    title: 'Squad Roles: OWNER, EDITOR & VIEWER Permissions',
    titleVi: 'Phân quyền trong nhóm: Trưởng nhóm và Thành viên',
    summary: 'Exact permission rules for Trip Owners and Squad Members (including legacy Editor/Viewer compatibility).',
    summaryVi: 'Quyền hạn cụ thể của Trưởng nhóm và Thành viên tham gia chuyến đi.',
    answer:
      'OWNER has full control (itinerary, mark stop completion, privacy, invite/remove members, delete). MEMBER (USER · compatible with legacy EDITOR/VIEWER invites) can view everything, upload check-in photos, log expenses, toggle packing items assigned to them, chat in Private Squad Chat, and leave the trip.',
    answerVi:
      'Trưởng nhóm có toàn quyền điều hành lịch trình (chỉnh sửa điểm dừng, hoàn thành chặng, cài đặt riêng tư, mời/xóa thành viên và xóa chuyến đi). Thành viên có thể xem toàn bộ lộ trình, tải thêm ảnh kỷ niệm, thêm chi phí nhóm, đánh dấu đồ dùng được giao cho mình và trò chuyện trong Nhóm.',
    steps: [
      'Trip Owners manage squad members in Plan -> Manage -> Squad Roster.',
      'Members can upload stop photos, log expenses, and toggle assigned packing items.',
    ],
    stepsVi: [
      'Trưởng nhóm quản lý danh sách thành viên tại Lịch trình -> Quản lý -> Thành viên nhóm.',
      'Thành viên có thể đóng góp ảnh kỷ niệm, ghi chi phí nhóm và đánh dấu món đồ được giao.',
    ],
    keywords: ['role', 'owner', 'editor', 'viewer', 'read only', 'permission', 'phan quyen', 'chi xem', 'truong nhom', 'thanh vien'],
  },
  {
    id: 'kb-squad-chat-packing-realtime',
    category: 'SQUAD',
    title: 'Private Squad Chat, Shared Packing Checklist & Real-Time Sync',
    titleVi: 'Trò chuyện nhóm riêng tư, Hành lý chung & Đồng bộ thời gian thực',
    summary: 'Dedicated trip-only chat, MongoDB-persisted packing list, and instant Socket.IO device sync.',
    summaryVi: 'Kênh chat riêng của từng chuyến đi, danh sách hành lý chung lưu trữ bền vững và đồng bộ tức thì.',
    answer:
      'Every trip includes a Private Squad Chat tab (strictly restricted to invited teammates) and a real database-backed Shared Packing Checklist in Manage. All messages, check-in photos, itinerary edits, packing toggles, and expenses sync live across squad devices via WebSockets.',
    answerVi:
      'Mỗi chuyến đi có tab Trò chuyện nhóm riêng tư (chỉ dành cho thành viên được mời) và Danh sách hành lý chung trong mục Quản lý. Tất cả tin nhắn, ảnh check-in, thay đổi lộ trình, đánh dấu hành lý và chi phí đều đồng bộ tức thì giữa các thiết bị.',
    steps: [
      'Use Plan Details -> Chat for private trip coordination with instant notifications.',
      'Use Plan Details -> Manage -> Shared Packing Checklist to add, categorize, assign, and check off items.',
    ],
    stepsVi: [
      'Dùng Chi tiết lịch trình -> Trò chuyện để trao đổi riêng với nhóm kèm thông báo tức thì.',
      'Dùng Chi tiết lịch trình -> Quản lý -> Hành lý chung để thêm, phân công và đánh dấu vật dụng.',
    ],
    keywords: ['squad chat', 'packing', 'real-time', 'sync', 'socket', 'nhan tin nhom', 'dong bo'],
  },
  {
    id: 'kb-expense-split-algorithm',
    legacyFaqId: 'faq-3',
    category: 'EXPENSES',
    title: 'How does the Squad expense splitting & Greedy debt settlement work?',
    titleVi: 'Tính năng chia tiền nhóm và tối giản công nợ hoạt động thế nào?',
    summary: '3 split modes (Equal, By Amount, By Items with tax/tip) + O(N log N) minimal transfers.',
    summaryVi: '3 chế độ chia (Đều, Theo số tiền, Theo từng món kèm thuế/phí) và rút gọn giao dịch chuyển khoản.',
    answer:
      'In Plan Details -> Expenses, log shared costs with real Camera/Gallery receipt photos and split Equally, By Amount, or By Items (assigning individual dishes + proportional tax/tip). Nomadix\'s O(N log N) Greedy Minimum Cash-Flow algorithm condenses tangled debts into at most N-1 direct transfers.',
    answerVi:
      'Tại Chi tiết lịch trình -> mục Chi phí, ghi nhận khoản chi kèm ảnh hóa đơn thật và chọn chia Đều, Theo số tiền hoặc Theo từng món (tự động chia đều thuế và tiền thưởng theo tỷ lệ). Thuật toán tối ưu dòng tiền rút gọn mọi khoản nợ chéo thành tối đa N-1 giao dịch chuyển khoản.',
    steps: [
      'Open Plan Details -> Expenses and tap "+ Log New Expense".',
      'Attach an optional receipt photo and pick Equal, By Amount, or By Items.',
      'Review the simplified settlements and tap "Settle Up" once paid.',
    ],
    stepsVi: [
      'Mở Chi tiết lịch trình -> Chi phí và chạm "+ Thêm chi phí mới".',
      'Đính kèm ảnh hóa đơn nếu có rồi chọn Chia đều, Theo số tiền hoặc Theo từng món.',
      'Xem danh sách tất toán đã rút gọn và chạm "Tất toán" khi đã chuyển khoản.',
    ],
    keywords: ['expense', 'split bill', 'debt', 'settle', 'greedy', 'receipt', 'chia tien', 'hoa don'],
  },
  {
    id: 'kb-payment-security',
    legacyFaqId: 'faq-4',
    category: 'EXPENSES',
    title: 'Is my payment card information secure on Nomadix?',
    titleVi: 'Thông tin thẻ thanh toán trên Nomadix có được bảo mật không?',
    summary: 'PCI-DSS Level 1 tokenization with zero CVV/CVC storage.',
    summaryVi: 'Mã hóa chuẩn PCI-DSS cấp độ 1, tuyệt đối không lưu mã bảo mật CVV/CVC.',
    answer:
      'All card payments use PCI-DSS Level 1 tokenization. Nomadix never stores full card numbers or CVV/CVC codes on our servers — only masked last-4-digit identifiers appear in Payment Methods.',
    answerVi:
      'Mọi thanh toán thẻ đều sử dụng mã hóa token đạt chuẩn PCI-DSS cấp độ 1. Nomadix không bao giờ lưu số thẻ đầy đủ hoặc mã CVV/CVC trên máy chủ — chỉ hiển thị 4 chữ số cuối đã che trong mục Phương thức thanh toán.',
    steps: [
      'View or remove saved cards anytime under Profile -> Payment Methods.',
      'Report any unexpected charge immediately via the AI Assistant for Priority Refund escalation.',
    ],
    stepsVi: [
      'Xem hoặc gỡ thẻ đã lưu bất cứ lúc nào tại Hồ sơ -> Phương thức thanh toán.',
      'Báo cáo ngay giao dịch lạ qua Trợ lý AI hỗ trợ để được chuyên viên xử lý ưu tiên.',
    ],
    keywords: ['payment', 'card', 'cvv', 'pci', 'security', 'bao mat the', 'the thanh toan'],
  },
  {
    id: 'kb-stop-memories-photos',
    category: 'PRIVACY_EXPLORE',
    title: 'How to attach real check-in photos to stops in your Plan',
    titleVi: 'Cách đính kèm ảnh check-in thực tế vào từng điểm dừng',
    summary: 'Tap any stop, open the unified Add Photo popup (Camera/Library), and store privately on Cloudflare R2.',
    summaryVi: 'Chạm vào thẻ điểm dừng, chọn chụp ảnh hoặc thư viện ảnh để lưu trữ riêng tư trên Cloudflare R2.',
    answer:
      'Tap any stop card in Plan -> Itinerary to open Stop Details, tap "Add Photo", and choose Camera or Photo Library. Photos upload to Cloudflare R2, appear inline on the stop card, sync live to your squad, and remain strictly PRIVATE unless you publish them.',
    answerVi:
      'Chạm vào thẻ điểm dừng trong Lịch trình -> Lộ trình để mở Chi tiết điểm dừng, chọn "Thêm ảnh" từ Máy ảnh hoặc Thư viện ảnh. Ảnh tải lên Cloudflare R2, hiện xem trước ngay trên thẻ điểm dừng, đồng bộ tới nhóm và luôn giữ RIÊNG TƯ trừ khi bạn chọn chia sẻ.',
    steps: [
      'Tap any stop card in Plan -> Itinerary.',
      'Tap "Add Photo" -> select Camera or Photo Library.',
      'Check-in photos also unlock Verified City Stamps on your profile.',
    ],
    stepsVi: [
      'Chạm vào thẻ điểm dừng bất kỳ trong Lịch trình -> Lộ trình.',
      'Chạm "Thêm ảnh" -> chọn Máy ảnh hoặc Thư viện ảnh.',
      'Ảnh check-in cũng giúp mở khóa Dấu ấn thành phố xác thực trên hồ sơ của bạn.',
    ],
    keywords: ['photo', 'memory', 'check-in', 'camera', 'library', 'r2', 'them anh', 'chup anh'],
  },
  {
    id: 'kb-privacy-consent-revoke',
    category: 'PRIVACY_EXPLORE',
    title: 'Privacy-First Publishing: 3 Consent Levels & 1-Tap Instant Revoke',
    titleVi: 'Chia sẻ ưu tiên quyền riêng tư: 3 mức kiểm soát & Thu hồi tức thì',
    summary: 'Private by Default -> Route Only -> Selected Photos, with 1-tap instant revoke back to Private.',
    summaryVi: 'Mặc định Riêng tư -> Chỉ tuyến đường -> Ảnh đã chọn, thu hồi về riêng tư chỉ với 1 chạm.',
    answer:
      'Every trip defaults to PRIVATE. Tap the Privacy Shield icon to optionally publish Route Only (Photos Hidden) or Route + Selected Photos (only the exact photos you tick). Anonymized Budget & POI Grounding toggles default OFF, and 1-tap Revoke returns the trip to PRIVATE immediately.',
    answerVi:
      'Mọi chuyến đi mặc định ở chế độ RIÊNG TƯ. Chạm biểu tượng Khiên quyền riêng tư để tùy chọn chia sẻ Chỉ tuyến đường (ẩn ảnh) hoặc Tuyến đường kèm Ảnh đã chọn. Bạn có thể chạm Thu hồi bất cứ lúc nào để đưa lịch trình về riêng tư ngay lập tức.',
    steps: [
      'Tap the Privacy Shield icon in Plan Details (OWNER/EDITOR).',
      'Pick your consent level and tick exact photos if sharing photos.',
      'Tap Save or tap "Revoke to Private" anytime to remove it from Explore immediately.',
    ],
    stepsVi: [
      'Chạm biểu tượng Khiên quyền riêng tư trong Chi tiết lịch trình.',
      'Chọn mức chia sẻ và đánh dấu từng ảnh muốn hiển thị công khai.',
      'Chạm Lưu hoặc "Thu hồi về riêng tư" bất cứ lúc nào để gỡ khỏi Khám phá ngay.',
    ],
    keywords: ['privacy', 'publish', 'revoke', 'consent', 'private', 'quyen rieng tu', 'thu hoi'],
  },
  {
    id: 'kb-explore-fork-remix',
    category: 'PRIVACY_EXPLORE',
    title: 'How to Explore real trips & 1-Tap Fork & Remix with AI',
    titleVi: 'Cách khám phá hành trình thực tế & Sao chép bằng AI chỉ với 1 chạm',
    summary: 'Browse verified trips by City/Pace, Like/Save favorites, and clone privately into your Plan.',
    summaryVi: 'Duyệt các lịch trình cộng đồng theo Thành phố/Nhịp độ, Thích/Lưu bài và sao chép riêng tư về Lịch trình.',
    answer:
      'Open the Explore tab (center N icon) to browse real itineraries shared by travelers. Filter by City or Pace, Like or Bookmark into Saved, and tap "Fork & Remix with AI" to clone the itinerary into a PRIVATE trip tailored to your dates.',
    answerVi:
      'Mở mục Khám phá (biểu tượng chữ N giữa thanh điều hướng) để xem các lịch trình thật từ du khách. Lọc theo Thành phố hoặc Nhịp độ, thả Tim hoặc Lưu bài và chạm "Dùng lịch trình này với AI" để sao chép thành chuyến đi RIÊNG TƯ theo ngày của bạn.',
    steps: [
      'Open Explore and filter by City, Pace, or keyword search.',
      'Tap Heart / Bookmark to save or tap "Fork & Remix with AI" to clone into Plan.',
    ],
    stepsVi: [
      'Mở Khám phá và lọc theo Thành phố, Nhịp độ hoặc từ khóa.',
      'Chạm Tim / Đánh dấu để lưu hoặc chạm "Dùng lịch trình này với AI" để đưa vào Lịch trình.',
    ],
    keywords: ['explore', 'blueprint', 'fork', 'remix', 'clone', 'saved', 'kham pha', 'sao chep'],
  },
  {
    id: 'kb-report-fake-content',
    category: 'PRIVACY_EXPLORE',
    title: 'How to report fake locations, scams, or offensive photos on Explore',
    titleVi: 'Cách báo cáo địa điểm giả, lừa đảo hoặc ảnh phản cảm trên Khám phá',
    summary: 'Tap the 3-dots (⋯) menu on any public Explore card to submit a safety report & tracked ticket.',
    summaryVi: 'Chạm biểu tượng 3 chấm (⋯) trên thẻ bài đăng công khai để gửi báo cáo kiểm duyệt và theo dõi xử lý.',
    answer:
      'Tap the three-dots (⋯) icon in the header of any public Explore card, choose a reason ("Fake or Non-Existent Location", "Offensive or Inappropriate Photo / Content", Scam, Harassment), and submit. Nomadix hides the post immediately and creates a tracked CONTENT_REPORT ticket.',
    answerVi:
      'Chạm biểu tượng ba chấm (⋯) trên thẻ bài đăng công khai ở mục Khám phá, chọn lý do (Địa điểm giả, Ảnh/nội dung phản cảm, Lừa đảo, Quấy rối) và gửi báo cáo. Bài đăng sẽ được ẩn ngay lập tức kèm mã phiếu theo dõi kiểm duyệt.',
    steps: [
      'Tap the ⋯ menu on any public trip card in Explore.',
      'Pick the violation reason and add optional details.',
      'Submit — track moderation updates via Notifications and Help & Support.',
    ],
    stepsVi: [
      'Chạm nút ⋯ trên thẻ bài đăng công khai bất kỳ tại Khám phá.',
      'Chọn lý do vi phạm và nhập thêm mô tả nếu cần.',
      'Gửi báo cáo — theo dõi kết quả kiểm duyệt trong Thông báo và Trợ giúp & Hỗ trợ.',
    ],
    keywords: ['report', 'fake location', 'offensive', 'scam', 'three dots', 'bao cao', 'dia diem gia', 'phan cam'],
  },
  {
    id: 'kb-xp-levels-frames',
    category: 'GAMIFICATION',
    title: 'How Explorer XP, Levels (Lv.1–Lv.5) & Avatar Frames work',
    titleVi: 'Điểm kinh nghiệm (XP), Cấp độ (Lv.1–Lv.5) & Khung đại diện hoạt động ra sao?',
    summary: 'Anti-farm XP rules from publishing trips (+150 XP), Likes (+20), Saves (+30), and Forks (+50).',
    summaryVi: 'Quy tắc nhận XP từ chia sẻ hành trình (+150 XP), Lượt thích (+20), Lưu (+30) và Sao chép (+50).',
    answer:
      'Earn real Explorer XP from verified travel milestones (+150 XP for sharing a trip, +20 XP per Like, +30 XP per Save, +50 XP per Fork) with anti-farm guards. Leveling from Lv.1 to Lv.5 unlocks glowing Avatar Level Frames and Level Milestone cards.',
    answerVi:
      'Tích lũy điểm kinh nghiệm từ các cột mốc thật (+150 XP khi chia sẻ hành trình, +20 XP mỗi Lượt thích, +30 XP mỗi Lượt lưu, +50 XP mỗi Lượt sao chép) với cơ chế chống gian lận. Tăng cấp từ Lv.1 đến Lv.5 giúp mở khóa Khung ảnh đại diện phát sáng và thẻ Danh hiệu.',
    steps: [
      'View your current Level, XP bar, and active Level Frame on the Profile tab.',
      'Complete real trips and share helpful routes to unlock higher tiers.',
    ],
    stepsVi: [
      'Xem cấp độ hiện tại, thanh XP và Khung đại diện đang dùng tại mục Hồ sơ.',
      'Hoàn thành chuyến đi và chia sẻ lộ trình chất lượng để mở khóa cấp bậc cao hơn.',
    ],
    keywords: ['xp', 'level', 'frame', 'avatar ring', 'rank', 'kinh nghiem', 'cap do', 'khung avatar'],
  },
  {
    id: 'kb-city-stamps-public-profile',
    category: 'GAMIFICATION',
    title: 'Verified City Stamps & Viewing Public Traveler Profiles (No Email Shared)',
    titleVi: 'Dấu ấn thành phố xác thực & Xem hồ sơ du khách công khai (Bảo mật email)',
    summary: 'Unlock City Stamps with stop photos and tap any avatar to inspect public profiles safely.',
    summaryVi: 'Mở khóa huy hiệu thành phố bằng ảnh check-in và chạm vào ảnh đại diện để xem hồ sơ công khai.',
    answer:
      'Attaching real stop photos unlocks that city\'s Verified City Stamp card in Achievements & City Stamps. Tap any traveler\'s avatar across Explore, Squad Manage, or Chat to view their Public Profile (Level Frame, XP, Stats & Achievements) — personal emails and phone numbers are strictly hidden.',
    answerVi:
      'Đính kèm ảnh check-in thực tế tại điểm dừng giúp mở khóa Dấu ấn thành phố xác thực trong bộ Thành tựu. Chạm ảnh đại diện của bất kỳ du khách nào tại Khám phá, Quản lý nhóm hoặc Trò chuyện để xem Hồ sơ công khai — email và số điện thoại cá nhân được bảo mật tuyệt đối.',
    steps: [
      'Upload at least 1 real stop photo in a destination to unlock its City Stamp.',
      'Tap any person\'s avatar to view their public achievements without exposing private PII.',
    ],
    stepsVi: [
      'Tải lên ít nhất 1 ảnh điểm dừng thực tế tại thành phố để mở khóa Dấu ấn thành phố.',
      'Chạm vào ảnh đại diện bất kỳ để xem thành tựu công khai mà không lộ thông tin cá nhân.',
    ],
    keywords: ['badge', 'achievement', 'city stamp', 'public profile', 'avatar', 'huy hieu', 'thanh tuu'],
  },
  {
    id: 'kb-forgot-password-otp',
    category: 'ACCOUNT',
    title: 'How to reset your password using Phone Number OTP (+84)',
    titleVi: 'Cách đặt lại mật khẩu bằng mã OTP qua số điện thoại (+84)',
    summary: 'Country-flag phone recovery, 6-digit OTP verification, and automatic old-session revocation.',
    summaryVi: 'Khôi phục tài khoản theo mã quốc gia, xác thực OTP 6 chữ số và tự động đăng xuất phiên cũ.',
    answer:
      'Tap "Forgot Password?" on the Login screen, pick your country dial code (e.g., +84), enter your registered phone number, verify the 6-digit OTP, and save your new password. Previous sessions are automatically revoked.',
    answerVi:
      'Chạm "Quên mật khẩu?" tại màn hình Đăng nhập, chọn mã vùng quốc gia (ví dụ: +84), nhập số điện thoại đã đăng ký, xác thực mã OTP 6 chữ số và lưu mật khẩu mới. Các phiên đăng nhập cũ sẽ tự động bị thu hồi.',
    steps: [
      'Tap "Forgot Password?" on Login.',
      'Select country flag/code and enter your registered phone number.',
      'Verify the 6-digit OTP and set a strong new password.',
    ],
    stepsVi: [
      'Chạm "Quên mật khẩu?" trên màn hình Đăng nhập.',
      'Chọn quốc kỳ / mã vùng và nhập số điện thoại đã đăng ký.',
      'Nhập mã OTP 6 chữ số và thiết lập mật khẩu mới đủ mạnh.',
    ],
    keywords: ['password', 'forgot password', 'reset', 'otp', 'phone', 'quen mat khau', 'ma otp'],
  },
  {
    id: 'kb-notifications-alerts',
    category: 'ACCOUNT',
    title: 'How Real-Time Notifications work (Chat, Flights, Hotels, Plans & Support)',
    titleVi: 'Thông báo thời gian thực hoạt động như thế nào?',
    summary: 'Floating top toast banners + persistent Bell inbox for every live event.',
    summaryVi: 'Biểu ngữ nổi tức thì cùng hộp thư Chuông lưu trữ thông báo đặt vé, lịch trình, tin nhắn và hỗ trợ.',
    answer:
      'Nomadix pushes instant notifications (floating top banner + Bell inbox on Explore) for Squad Chat & Direct Messages, Flight bookings/refunds, Hotel reservations, Squad Plan invites/joins, and Support Ticket / Report replies.',
    answerVi:
      'Nomadix gửi thông báo tức thì (biểu ngữ nổi phía trên kèm hộp thư Chuông tại Khám phá) cho Tin nhắn nhóm, Đặt vé & hoàn tiền máy bay, Đặt phòng khách sạn, Lời mời lịch trình và Phản hồi từ bộ phận hỗ trợ.',
    steps: [
      'Tap any live floating notification banner or the Bell icon on Explore.',
      'Tap individual items to mark read or tap "Mark all as read".',
    ],
    stepsVi: [
      'Chạm vào biểu ngữ thông báo nổi hoặc biểu tượng Chuông tại Khám phá.',
      'Chạm từng mục để đánh dấu đã đọc hoặc chọn "Đánh dấu tất cả đã đọc".',
    ],
    keywords: ['notification', 'alert', 'bell', 'unread', 'banner', 'thong bao', 'chuong'],
  },
  {
    id: 'kb-currency-weather',
    category: 'ACCOUNT',
    title: 'Using Live Currency Converter & Destination Weather Forecast',
    titleVi: 'Sử dụng quy đổi tiền tệ trực tiếp & Dự báo thời tiết điểm đến',
    summary: '12+ live exchange rates and rain-aware Open-Meteo planning forecasts.',
    summaryVi: 'Hỗ trợ quy đổi hơn 12 loại tiền tệ theo thời gian thực và dự báo thời tiết khi lập lịch trình AI.',
    answer:
      'Nomadix tracks live rates across 12+ currencies (VND, USD, EUR, JPY, SGD, THB, KRW, etc.) and pulls live Open-Meteo destination forecasts automatically when generating AI itineraries.',
    answerVi:
      'Nomadix cập nhật tỷ giá trực tiếp hơn 12 loại tiền tệ (VND, USD, EUR, JPY, SGD, THB, KRW...) và tự động lấy dữ liệu thời tiết Open-Meteo của điểm đến khi AI lập kế hoạch để tránh mưa.',
    steps: [
      'Change your preferred display currency under Profile -> App Settings.',
      'Weather forecasts are applied automatically by the Weather Agent during AI planning.',
    ],
    stepsVi: [
      'Đổi đơn vị tiền tệ hiển thị tại Hồ sơ -> Cài đặt ứng dụng.',
      'Dự báo thời tiết được Tác tử Thời tiết tự động áp dụng khi lập lịch trình AI.',
    ],
    keywords: ['currency', 'exchange rate', 'weather', 'forecast', 'ty gia', 'thoi tiet'],
  },
  {
    id: 'kb-trust-safety-sanctions',
    category: 'ACCOUNT',
    title: 'Trust & Safety Guidelines and Account Restrictions (SOCIAL_BAN vs ACCOUNT_BAN)',
    titleVi: 'Quy tắc an toàn cộng đồng & Phân cấp hạn chế tài khoản',
    summary: 'Tiered enforcement protects paid flight/hotel bookings during social restrictions.',
    summaryVi: 'Cơ chế kiểm duyệt phân tầng bảo vệ quyền truy cập vé và đặt phòng đã thanh toán.',
    answer:
      'SOCIAL_BAN restricts public posting/messaging for community guideline violations while preserving full access to paid Flight Tickets, Hotel Bookings, and Private Plans. ACCOUNT_BAN applies only to severe fraud or abuse. Use the AI Support Assistant to submit an appeal if needed.',
    answerVi:
      'Hạn chế tương tác xã hội tạm khóa việc đăng tải hoặc nhắn tin công khai khi vi phạm quy tắc cộng đồng nhưng vẫn giữ nguyên quyền xem Vé máy bay, Đặt phòng khách sạn đã thanh toán và Lịch trình riêng tư. Khóa toàn bộ tài khoản chỉ áp dụng cho hành vi gian lận nghiêm trọng. Bạn có thể gửi khiếu nại qua Trợ lý AI hỗ trợ.',
    steps: [
      'Review Nomadix policies under Profile -> Legal & Privacy.',
      'Escalate through the AI Support Assistant to appeal a restriction.',
    ],
    stepsVi: [
      'Xem chính sách sử dụng tại Hồ sơ -> Pháp lý & Riêng tư.',
      'Kết nối qua Trợ lý AI hỗ trợ để gửi yêu cầu xem xét lại hạn chế.',
    ],
    keywords: ['ban', 'suspended', 'restricted', 'policy', 'appeal', 'khoa tai khoan', 'khieu nai'],
  },
];

export function localizeSupportKbCategories(categories = SUPPORT_KB_CATEGORIES, language = 'en') {
  const isVi = String(language || 'en').toLowerCase() === 'vi';
  return (Array.isArray(categories) ? categories : SUPPORT_KB_CATEGORIES).map((cat) => {
    const localMatch = SUPPORT_KB_CATEGORIES.find((c) => c.id === cat.id);
    return {
      ...cat,
      label: isVi
        ? cat.labelVi || localMatch?.labelVi || cat.label
        : localMatch?.label || cat.label,
    };
  });
}

export function localizeSupportKbArticles(articles = SUPPORT_KB_ARTICLES, language = 'en') {
  const isVi = String(language || 'en').toLowerCase() === 'vi';
  return (Array.isArray(articles) ? articles : SUPPORT_KB_ARTICLES).map((art) => {
    const localMatch = SUPPORT_KB_ARTICLES.find((a) => a.id === art.id);
    if (!isVi) {
      return {
        ...art,
        title: localMatch?.title || art.title,
        summary: localMatch?.summary || art.summary,
        answer: localMatch?.answer || art.answer,
        steps: Array.isArray(localMatch?.steps) ? localMatch.steps : art.steps,
      };
    }
    return {
      ...art,
      title: art.titleVi || localMatch?.titleVi || art.title,
      summary: art.summaryVi || localMatch?.summaryVi || art.summary,
      answer: art.answerVi || localMatch?.answerVi || art.answer,
      steps:
        Array.isArray(art.stepsVi) && art.stepsVi.length > 0
          ? art.stepsVi
          : Array.isArray(localMatch?.stepsVi) && localMatch.stepsVi.length > 0
          ? localMatch.stepsVi
          : art.steps,
    };
  });
}

export function filterKnowledgeBase(articles = SUPPORT_KB_ARTICLES, { category = 'ALL', query = '' } = {}) {
  const cleanCat = String(category || 'ALL').toUpperCase();
  const base =
    cleanCat !== 'ALL'
      ? articles.filter((a) => String(a.category || '').toUpperCase() === cleanCat)
      : articles;

  const q = String(query || '').trim().toLowerCase();
  if (!q) return base;

  return base.filter((a) => {
    const hay = `${a.title || ''} ${a.titleVi || ''} ${a.summary || ''} ${a.summaryVi || ''} ${a.answer || ''} ${a.answerVi || ''} ${(a.keywords || []).join(' ')}`.toLowerCase();
    return hay.includes(q);
  });
}
