export const common: Record<string, string> = {
  // Actions
  'common.cancel': 'Hủy',
  'common.save': 'Lưu',
  'common.saveChanges': 'Lưu thay đổi',
  'common.delete': 'Xóa',
  'common.remove': 'Gỡ bỏ',
  'common.done': 'Xong',
  'common.close': 'Đóng',
  'common.add': 'Thêm',
  'common.edit': 'Sửa',
  'common.next': 'Tiếp tục',
  'common.back': 'Quay lại',
  'common.skip': 'Bỏ qua',
  'common.continue': 'Tiếp tục',
  'common.retry': 'Thử lại',
  'common.search': 'Tìm kiếm',
  'common.clear': 'Xóa',
  'common.confirm': 'Xác nhận',
  'common.ok': 'OK',
  'common.apply': 'Áp dụng',
  'common.reset': 'Đặt lại',
  'common.viewAll': 'Xem tất cả',
  'common.loading': 'Đang tải…',
  'common.error': 'Đã xảy ra lỗi',
  'common.required': 'Bắt buộc',
  'errorBoundary.message':
    'Không thể hiển thị màn hình. Dữ liệu của bạn không bị thay đổi.',
  'common.optional': 'Không bắt buộc',
  'common.deleteConfirmTitle': 'Xóa mục này?',
  'common.deleteConfirmMessage': 'Hành động này không thể hoàn tác.',

  // Accessibility labels
  'a11y.goBack': 'Quay lại',
  'a11y.closeOverlay': 'Đóng lớp phủ',
  'a11y.closeModal': 'Đóng hộp thoại',
  'a11y.clearText': 'Xóa nội dung',
  'a11y.showPassword': 'Hiện mật khẩu',
  'a11y.hidePassword': 'Ẩn mật khẩu',
  'a11y.clearAmount': 'Xóa số tiền',

  'common.maxAmount': 'Số tiền quá lớn. Mức tối đa là {amount}.',
  'common.insufficientFunds':
    '{name} chỉ còn {amount}. Hãy giảm số tiền hoặc chọn tài khoản khác.',
  'common.thisWallet': 'Ví này',
  'notifications.billReminderTitle': '🔔 Nhắc hóa đơn: {title}',
  'notifications.billReminderBody':
    '{title} ({amount}) đến hạn vào ngày {day}. Hãy nhớ thanh toán đúng hạn!',
  'notifications.recurringReminderTitle': '🔔 Giao dịch định kỳ: {title}',
  'notifications.recurringReminderBody':
    '{title} ({amount}) sẽ được ghi tự động vào {date}.',
  'notifications.channelName': 'Nhắc hóa đơn & định kỳ',
  'notifications.channelDescription': 'Thông báo cho ngày đến hạn hóa đơn',

  'api.timeout': 'Kết nối quá thời gian. Vui lòng kiểm tra mạng và thử lại.',
  'api.network':
    'Không thể kết nối tới máy chủ. Vui lòng kiểm tra mạng và thử lại.',
  'walletType.cash': 'Tiền mặt',
  'walletType.bank': 'Ngân hàng',
  'walletType.card': 'Thẻ',
  'biometrics.faceId': 'Face ID',
  'biometrics.touchId': 'Touch ID',
  'biometrics.biometrics': 'Sinh trắc học',
  'biometrics.fingerprint': 'Vân tay',
  'biometrics.faceUnlock': 'Mở khóa bằng khuôn mặt',

  'errors.loadReminders': 'Không tải được nhắc hóa đơn',
  'errors.loadBudgets': 'Không tải được ngân sách',
  'biometrics.unlockPrompt': 'Mở khóa Monevo',

  'common.amount': 'Số tiền',
  'app.tagline': 'TÀI CHÍNH CÁ NHÂN',

  // In-app update prompt
  'update.title': 'Có bản cập nhật',
  'update.requiredTitle': 'Cần cập nhật',
  'update.message':
    'Đã có phiên bản mới của Monevo trên CH Play. Cập nhật để nhận các bản sửa lỗi mới nhất.',
  'update.requiredMessage':
    'Phiên bản này không còn được hỗ trợ. Hãy cập nhật để tiếp tục dùng Monevo.',
  'update.installed': 'Đang dùng',
  'update.latest': 'Bản trên CH Play',
  'update.action': 'Cập nhật ngay',
  'update.later': 'Để sau',

  // Currency names
  'currency.VND.name': 'Đồng Việt Nam',
  'currency.USD.name': 'Đô la Mỹ',
  'currency.EUR.name': 'Euro',
  'currency.GBP.name': 'Bảng Anh',
  'currency.JPY.name': 'Yên Nhật',
  'currency.KRW.name': 'Won Hàn Quốc',
  'currency.AUD.name': 'Đô la Úc',
  'currency.SGD.name': 'Đô la Singapore',
};
