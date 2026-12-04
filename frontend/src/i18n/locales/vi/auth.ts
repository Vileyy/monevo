export const auth: Record<string, string> = {
  // Onboarding
  'onboarding.wallets.badge': 'QUẢN LÝ VÍ',
  'onboarding.wallets.title': 'Mọi tài khoản của bạn\nTrong một nơi',
  'onboarding.wallets.subtitle':
    'Theo dõi số dư tiền mặt, ngân hàng và thẻ mà bạn tự nhập. Số dư tự động cập nhật khi bạn ghi giao dịch.',
  'onboarding.transactions.badge': 'THEO DÕI CHI TIÊU',
  'onboarding.transactions.title': 'Ghi chi tiêu\nChỉ trong vài giây',
  'onboarding.transactions.subtitle':
    'Phân loại chi tiêu hằng ngày dễ dàng với gợi ý thông minh, ghi chú riêng và lối tắt số tiền nhanh.',
  'onboarding.insights.badge': 'GÓC NHÌN THÔNG MINH',
  'onboarding.insights.title':
    'Xem tiền của bạn đi đâu\nVà lên kế hoạch tiết kiệm',
  'onboarding.insights.subtitle':
    'Xem lại dòng tiền, phân bổ theo danh mục và tiến độ tiết kiệm từ những gì bạn đã nhập.',
  'onboarding.getStarted': 'Bắt đầu',
  'onboarding.alreadyHaveAccount': 'Đã có tài khoản? ',
  'onboarding.signIn': 'Đăng nhập',
  'onboarding.disclaimer':
    'Monevo không kết nối với ngân hàng của bạn và không chuyển tiền.',
  'onboarding.skipA11y': 'Bỏ qua giới thiệu',

  // Onboarding mock illustrations
  'onboarding.mock.bank': 'NGÂN HÀNG',
  'onboarding.mock.everydayBank': 'Ngân hàng hằng ngày',
  'onboarding.mock.cash': 'TIỀN MẶT',
  'onboarding.mock.dailyCash': 'Tiền mặt hằng ngày',
  'onboarding.mock.dinnerWithFriends': 'Ăn tối cùng bạn bè',
  'onboarding.mock.foodCash': 'Ăn uống · Tiền mặt',
  'onboarding.mock.monthlySalary': 'Lương tháng',
  'onboarding.mock.salaryBank': 'Lương · Ngân hàng',
  'onboarding.mock.cityTransport': 'Di chuyển trong phố',
  'onboarding.mock.transportCard': 'Di chuyển · Thẻ',
  'onboarding.mock.netSavings': 'TIẾT KIỆM RÒNG',
  'onboarding.mock.savedPercent': 'Đã tiết kiệm {percent}%',
  'onboarding.mock.foodDining': 'Ăn uống',
  'onboarding.mock.shoppingBills': 'Mua sắm & hóa đơn',

  // Sign in / sign up screen
  'auth.tagline': 'Đăng nhập để tiếp tục',
  'auth.continueWithGoogle': 'Tiếp tục với Google',
  'auth.continueAsGuest': 'Tiếp tục với tư cách khách',
  'auth.or': 'hoặc',
  'auth.biometricHint': 'Hoặc tiếp tục với {name} bằng {biometric}',
  'auth.guestHint':
    'Khám phá với tài khoản tạm thời. Không cần đăng nhập Google.',
  'auth.signInHint':
    'Lần đầu đến đây? Tài khoản của bạn được tạo tự động, không cần mật khẩu.',
  'auth.a11y.signInWithBiometric': 'Đăng nhập bằng {biometric}',

  // Legal footer
  'auth.legal.agreePrefix': 'Bạn đồng ý với ',
  'auth.legal.terms': 'Điều khoản',
  'auth.legal.privacy': 'Quyền riêng tư',
  'auth.legal.deleteAccount': 'Xóa tài khoản',

  // Alerts
  'auth.sessionError.title': 'Lỗi phiên đăng nhập',
  'auth.sessionError.message':
    'Không thể lấy mã xác thực từ Clerk. Vui lòng thử lại.',
  'auth.googleSignIn.title': 'Đăng nhập Google',
  'auth.guestName': 'Khách',
  'auth.guestAccess.title': 'Truy cập khách',
  'auth.unavailable.title': 'Không khả dụng',
  'auth.noSavedAccount.title': 'Chưa có tài khoản đã lưu',
  'auth.noSavedAccount.message':
    'Đăng nhập một lần, sau đó bạn có thể dùng {biometric} trong lần tới.',
  'auth.biometricUnavailable.title': '{biometric} không khả dụng',
  'auth.biometricUnavailable.message':
    'Hãy thiết lập {biometric} trong cài đặt thiết bị rồi thử lại.',

  // Errors
  'auth.errors.googleSignIn':
    'Không thể đăng nhập bằng Google. Vui lòng thử lại.',
  'auth.errors.legalUnavailable': 'Không thể mở trang này ngay bây giờ.',
  'auth.errors.unexpected': 'Đã xảy ra lỗi xác thực không mong muốn.',
  'auth.errors.emailRequired': 'Hãy nhập địa chỉ email của bạn.',
  'auth.errors.emailInvalid': 'Hãy nhập một địa chỉ email hợp lệ.',
  'auth.errors.passwordRequired': 'Hãy nhập mật khẩu của bạn.',
  'auth.errors.passwordTooShort': 'Mật khẩu phải có ít nhất 6 ký tự.',
  'auth.errors.invalidCredentials': 'Email hoặc mật khẩu không đúng.',
  'auth.errors.emailExists':
    'Đã có tài khoản dùng email này. Hãy đăng nhập thay vì đăng ký.',
  'auth.errors.createAccount':
    'Không thể tạo tài khoản của bạn. Vui lòng thử lại.',
  'auth.errors.signIn': 'Không thể đăng nhập cho bạn. Vui lòng thử lại.',
  'auth.errors.connection':
    'Không thể kết nối tới Monevo. Kiểm tra kết nối và thử lại.',
  'auth.errors.missingToken': 'Thiếu mã phiên đăng nhập Clerk.',
  'auth.errors.noAccessToken': 'Máy chủ không trả về mã truy cập.',
  'auth.errors.guestDisabled': 'Bản dựng này đã tắt truy cập khách.',
  'auth.errors.guestStart': 'Không thể bắt đầu phiên khách. Vui lòng thử lại.',
  'auth.errors.noGuestSession': 'Máy chủ không trả về phiên khách.',
};
