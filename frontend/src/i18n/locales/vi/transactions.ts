export const transactions: Record<string, string> = {
  // Screen
  'transactions.title': 'Lịch sử giao dịch',
  'transactions.recordsFound': 'Tìm thấy {count} giao dịch',
  'transactions.searchPlaceholder': 'Tìm trong ghi chú...',
  'transactions.filter.all': 'Tất cả',
  'transactions.filter.expenses': 'Chi tiêu',
  'transactions.filter.income': 'Thu nhập',
  'transactions.summary.totalIncome': 'Tổng thu nhập',
  'transactions.summary.totalExpense': 'Tổng chi tiêu',
  'transactions.showingAll': 'Đang hiển thị tất cả {count} giao dịch',
  'transactions.group.today': 'Hôm nay',
  'transactions.group.yesterday': 'Hôm qua',
  'transactions.sorted.highToLow': 'Sắp xếp: Cao → Thấp',
  'transactions.sorted.lowToHigh': 'Sắp xếp: Thấp → Cao',
  'transactions.other': 'Khác',
  'transactions.type.income': 'Thu nhập',
  'transactions.type.expense': 'Chi tiêu',

  // Empty state
  'transactions.empty.title': 'Không tìm thấy giao dịch',
  'transactions.empty.description':
    'Hãy thử điều chỉnh từ khóa tìm kiếm, cách sắp xếp hoặc bộ lọc để tìm thấy giao dịch bạn cần.',
  'transactions.empty.resetFilters': 'Đặt lại bộ lọc',
  'transactions.empty.addTransaction': 'Thêm giao dịch',

  // Filters & sorting
  'transactions.sort.latest': 'Mới nhất',
  'transactions.sort.highToLow': 'Cao → Thấp',
  'transactions.sort.lowToHigh': 'Thấp → Cao',
  'transactions.sort.allAccounts': 'Tất cả tài khoản',

  // Shared labels
  'transactions.label.category': 'Danh mục',
  'transactions.label.account': 'Tài khoản',
  'transactions.label.note': 'Ghi chú',
  'transactions.label.dateTime': 'Ngày & giờ',
  'transactions.label.addTo': 'Thêm vào',
  'transactions.label.recordFrom': 'Trừ từ',
  'transactions.action.proceed': 'Tiếp tục',

  // Row item
  'transactions.item.todayAt': 'Hôm nay · {time}',
  'transactions.item.a11y': '{category}, {note}, {amount}',

  // Detail modal
  'transactions.detail.title': 'Chi tiết giao dịch',
  'transactions.detail.dateAt': '{date} lúc {time}',
  'transactions.detail.deleteTitle': 'Xóa giao dịch',
  'transactions.detail.deleteMessage':
    'Bạn có chắc muốn xóa giao dịch này? Số dư ví của bạn sẽ được điều chỉnh tương ứng.',
  'transactions.detail.deleteButton': 'Xóa giao dịch',
  'transactions.detail.receiptLabel': 'Ảnh hóa đơn',
  'transactions.detail.receiptA11y': 'Xem ảnh hóa đơn',
  'transactions.detail.receiptClose': 'Đóng ảnh hóa đơn',

  // Add screen
  'transactions.add.title': 'Thêm giao dịch',
  'transactions.add.selectCategory': 'Chọn danh mục',
  'transactions.add.wallet': 'Ví',
  'transactions.add.selectWallet': 'Chọn ví',
  'transactions.add.addTo': 'Thêm vào',
  'transactions.add.recordFrom': 'Trừ từ',
  'transactions.add.noteLabel': 'Ghi chú (Không bắt buộc)',
  'transactions.add.notePlaceholder':
    'Ví dụ: Ăn trưa với đồng nghiệp, Mua thực phẩm...',
  'transactions.add.save': 'Lưu giao dịch',
  'transactions.add.thisCategory': 'danh mục này',
  'transactions.add.a11yCategory': 'Danh mục: {name}',
  'transactions.add.a11yWallet': 'Ví: {name}',
  'transactions.add.receiptLabel': 'Ảnh hóa đơn (không bắt buộc)',
  'transactions.add.receiptAdd': 'Thêm ảnh hóa đơn',
  'transactions.add.receiptSourceTitle': 'Thêm ảnh hóa đơn',
  'transactions.add.receiptCamera': 'Chụp ảnh',
  'transactions.add.receiptLibrary': 'Chọn từ thư viện',
  'transactions.add.receiptChange': 'Đổi ảnh',
  'transactions.add.receiptRemove': 'Xóa ảnh',
  'transactions.add.receiptSelected': 'Đã đính kèm ảnh hóa đơn',
  'transactions.add.receiptTooLargeTitle': 'Ảnh quá lớn',
  'transactions.add.receiptTooLargeMessage':
    'Hãy chọn ảnh hóa đơn nhỏ hơn 5 MB.',
  'transactions.add.receiptPermissionTitle': 'Cần quyền truy cập',
  'transactions.add.receiptPermissionCamera':
    'Monevo cần quyền camera để chụp ảnh hóa đơn. Bạn bật lại quyền này trong phần Cài đặt của điện thoại.',
  'transactions.add.receiptPermissionLibrary':
    'Monevo cần quyền thư viện ảnh để đính kèm hóa đơn. Bạn bật lại quyền này trong phần Cài đặt của điện thoại.',
  'transactions.add.receiptFailedTitle': 'Đã lưu giao dịch',
  'transactions.add.receiptFailedMessage':
    'Chưa tải được ảnh hóa đơn lên. Bạn có thể thêm lại sau.',

  // Note dictation
  'transactions.dictation.start': 'Nhập ghi chú bằng giọng nói',
  'transactions.dictation.stop': 'Dừng nhập giọng nói',
  'transactions.dictation.errorTitle': 'Chưa nhập được bằng giọng nói',
  'transactions.dictation.permissionDenied':
    'Monevo cần quyền micro để nghe bạn nói. Bạn bật lại quyền này trong phần Cài đặt của điện thoại.',
  'transactions.dictation.error.noSpeech':
    'Chưa nghe được gì. Bạn nói lại gần micro giúp mình nhé.',
  'transactions.dictation.error.network':
    'Nhận dạng giọng nói cần kết nối mạng. Kiểm tra Wi-Fi hoặc dữ liệu di động rồi thử lại.',
  'transactions.dictation.error.language':
    'Máy chưa hỗ trợ nhận dạng ngôn ngữ đang chọn. Bạn tải thêm gói ngôn ngữ trong Cài đặt.',
  'transactions.dictation.error.service':
    'Máy không có dịch vụ nhận dạng giọng nói. Bạn vẫn nhập ghi chú bằng bàn phím được.',
  'transactions.dictation.error.generic':
    'Chưa nhận dạng được giọng nói. Thử lại hoặc nhập ghi chú bằng bàn phím.',

  // Quick add modal
  'transactions.quick.newCategoryTitle': 'Danh mục mới',
  'transactions.quick.newCategorySubtitle':
    'Tạo danh mục chi tiêu hoặc thu nhập của riêng bạn',
  'transactions.quick.incomeTitle': 'Thêm thu nhập',
  'transactions.quick.expenseTitle': 'Thêm chi tiêu',
  'transactions.quick.subtitle': 'Được lưu vào sổ ngay lập tức',
  'transactions.quick.moneyIn': 'Tiền vào',
  'transactions.quick.moneyOut': 'Tiền ra',
  'transactions.quick.noAccountTitle': 'Chưa có tài khoản',
  'transactions.quick.noAccountMessage':
    'Mở biểu mẫu đầy đủ để thiết lập tài khoản trước.',
  'transactions.quick.openFullForm': 'Mở biểu mẫu đầy đủ',
  'transactions.quick.noCategoryHint':
    'Chưa có danh mục nào. Nhấn Mới để đặt tên và chọn biểu tượng.',
  'transactions.quick.a11yNewCategory': 'Danh mục mới',
  'transactions.quick.new': 'Mới',
  'transactions.quick.noteLabel': 'Ghi chú (không bắt buộc)',
  'transactions.quick.notePlaceholderIncome':
    'Ví dụ: Lương tháng 10, Dự án tự do',
  'transactions.quick.notePlaceholderExpense':
    'Ví dụ: Ăn trưa với đồng nghiệp, Đi taxi',
  'transactions.quick.missingDetailsTitle': 'Thiếu thông tin',
  'transactions.quick.missingDetailsMessage':
    'Hãy chọn tài khoản và danh mục trước khi lưu.',
  'transactions.quick.proceedConfirm':
    '{message}\n\nBạn vẫn muốn tiếp tục chứ?',
  'transactions.quick.moreDetails': 'Thêm ngày hoặc chi tiết khác',

  // Errors & alerts
  'transactions.error.title': 'Lỗi',
  'transactions.error.save': 'Không thể lưu giao dịch.',
  'transactions.error.delete': 'Không thể xóa giao dịch.',
  'transactions.error.invalidAmountTitle': 'Số tiền không hợp lệ',
  'transactions.error.amountPositive': 'Vui lòng nhập số tiền lớn hơn 0.',
  'transactions.error.noWalletTitle': 'Chưa chọn ví',
  'transactions.error.noWalletMessage':
    'Vui lòng chọn ví hoặc đợi một chút để ví mặc định được khởi tạo.',
  'transactions.error.noCategoryTitle': 'Chưa chọn danh mục',
  'transactions.error.noCategoryMessage':
    'Vui lòng chọn danh mục cho giao dịch này.',
  'transactions.error.insufficientTitle': 'Số dư không đủ',
  'transactions.error.budgetTitle': 'Vượt hạn mức ngân sách',
  'transactions.error.budgetMessage':
    'Khoản chi này sẽ vượt ngân sách tháng của bạn cho "{name}" {amount}.\n\nBạn vẫn muốn tiếp tục chứ?',

  // Accessibility labels
  'transactions.a11y.addTransaction': 'Thêm giao dịch',
  'transactions.a11y.filterByAccount': 'Lọc theo tài khoản',
  'transactions.a11y.sortTransactions': 'Sắp xếp giao dịch',
  'transactions.a11y.closeMenu': 'Đóng menu',
  'transactions.item.pendingSync': 'Chờ đồng bộ',
};
