import type {
  LegalChrome,
  LegalDocumentContent,
  LegalSection,
  LegalTextContext,
} from './legal.types';

/**
 * Vietnamese version of the legal pages. Same section ids as the English
 * document so anchors and deep links keep working in both languages.
 */

const PROVIDER_ROWS_VI = [
  {
    name: 'Clerk',
    href: 'https://clerk.com/legal/privacy',
    purpose: 'Xác thực và quản lý phiên đăng nhập.',
    location: 'Hoa Kỳ',
  },
  {
    name: 'Google',
    href: 'https://policies.google.com/privacy',
    purpose: 'Đăng nhập bằng Google, chỉ khi bạn chọn.',
    location: 'Hoa Kỳ',
  },
  {
    name: 'Amazon Web Services (AWS)',
    href: 'https://aws.amazon.com/privacy/',
    purpose: 'Máy chủ cho API và cơ sở dữ liệu PostgreSQL.',
    location: 'Úc (ap-southeast-2)',
  },
  {
    name: 'Expo',
    href: 'https://expo.dev/privacy',
    purpose: 'Công cụ build và phân phối ứng dụng.',
    location: 'Hoa Kỳ',
  },
  {
    name: 'PostHog',
    href: 'https://posthog.com/privacy',
    purpose: 'Phân tích sản phẩm theo màn hình và thao tác.',
    location: 'Hoa Kỳ',
  },
  {
    name: 'Sentry',
    href: 'https://sentry.io/privacy/',
    purpose: 'Theo dõi lỗi và chẩn đoán.',
    location: 'Hoa Kỳ',
  },
]
  .map(
    (provider) => `
            <tr>
              <td><a href="${provider.href}" rel="noopener noreferrer">${provider.name}</a></td>
              <td>${provider.purpose}</td>
              <td>${provider.location}</td>
            </tr>`,
  )
  .join('');

export const CHROME_VI: LegalChrome = {
  htmlLang: 'vi',
  skipLink: 'Tới nội dung chính',
  brandSub: 'Pháp lý',
  navLabel: 'Các trang pháp lý',
  nav: {
    privacy: 'Quyền riêng tư',
    terms: 'Điều khoản',
    'account-deletion': 'Xóa tài khoản',
  },
  tocTitle: 'Trong trang này',
  permalink: 'Liên kết tới {title}',
  lastUpdated: 'Cập nhật lần cuối',
  appliesTo: 'Áp dụng cho ứng dụng và API {app}',
  questionsEmail: 'Có câu hỏi về trang này? Gửi email tới',
  operatedBy: '{app} được vận hành bởi {operator} tại {country}.',
  operatedByShort: '{app} được vận hành bởi {operator}.',
  copyright: '© {year} {app}. Mọi quyền được bảo lưu.',
  footerNavLabel: 'Pháp lý',
  otherLanguageLabel: 'English',
  languageSwitchAria: 'Read this page in English',
  indexTitle: '{app} · Pháp lý',
  indexDescription: 'Thông tin pháp lý và quyền riêng tư của {app}.',
  indexEyebrow: 'Pháp lý & quyền riêng tư',
  indexHeading: 'Giải thích rõ ràng về quyền riêng tư.',
  indexLede:
    'Tất cả về cách {app} xử lý dữ liệu của bạn, các quy tắc khi dùng ứng dụng và cách xóa tài khoản.',
  indexCards: [
    [
      'privacy',
      'Quyền riêng tư',
      'Chính sách quyền riêng tư',
      'Chúng tôi thu thập gì, ai xử lý và cách yêu cầu xóa.',
    ],
    [
      'terms',
      'Điều khoản',
      'Điều khoản dịch vụ',
      'Quy tắc sử dụng ứng dụng, tài khoản, nội dung và trách nhiệm.',
    ],
    [
      'account-deletion',
      'Tài khoản',
      'Xóa tài khoản của bạn',
      'Xóa tài khoản và dữ liệu ngay trong ứng dụng hoặc qua email.',
    ],
  ],
};

export function privacyDocumentVi(ctx: LegalTextContext): LegalDocumentContent {
  const { appName, operatorName, contactEmail, country, base } = ctx;

  const sections: LegalSection[] = [
    {
      id: 'who-we-are',
      title: '1. Chúng tôi là ai',
      body: `
        <p>
          ${appName} là ứng dụng quản lý tài chính cá nhân do ${operatorName},
          một nhà phát triển độc lập tại ${country}, vận hành. Theo quy định pháp
          luật về bảo vệ dữ liệu, ${operatorName} là đơn vị kiểm soát dữ liệu đối
          với thông tin được mô tả trong chính sách này.
        </p>
        <p>
          Chính sách này áp dụng cho ứng dụng di động ${appName} và API phục vụ
          ứng dụng đó (gọi chung là "Dịch vụ"). Mọi câu hỏi hoặc yêu cầu về quyền
          riêng tư, vui lòng gửi tới
          <a href="mailto:${contactEmail}">${contactEmail}</a>.
        </p>`,
    },
    {
      id: 'information-we-collect',
      title: '2. Thông tin chúng tôi thu thập',
      body: `
        <p>
          Chúng tôi chỉ thu thập những gì cần để vận hành Dịch vụ. Bạn có thể dùng
          phần lớn ứng dụng mà không nhập thông tin tài chính, nhưng cần một tài
          khoản để lưu dữ liệu của mình.
        </p>

        <h3>Thông tin tài khoản</h3>
        <ul>
          <li>Địa chỉ email và tên hiển thị.</li>
          <li>
            Nếu bạn đăng nhập bằng Google: email, tên và ảnh đại diện mà Google
            chia sẻ với chúng tôi qua nhà cung cấp xác thực Clerk.
          </li>
          <li>
            Mã định danh xác thực do Clerk cấp và mã người dùng nội bộ dùng để
            liên kết dữ liệu của bạn.
          </li>
          <li>
            Nếu bạn đặt mật khẩu, mật khẩu chỉ được lưu dưới dạng băm có muối.
            Chúng tôi không bao giờ lưu mật khẩu ở dạng đọc được.
          </li>
          <li>
            Nếu bạn chọn "Tiếp tục với tư cách khách", chúng tôi tạo một tài khoản
            tạm với mã định danh ngẫu nhiên thay vì email của bạn. Tài khoản này
            tách biệt với mọi tài khoản khách khác và tự động bị xóa sau 14 ngày.
          </li>
        </ul>

        <h3>Dữ liệu tài chính bạn nhập</h3>
        <ul>
          <li>Tên ví, loại ví và số dư.</li>
          <li>Giao dịch thu và chi, ghi chú và ngày tháng.</li>
          <li>Danh mục, ngân sách hằng tháng và nhắc nhở hóa đơn.</li>
        </ul>
        <p>
          Những thông tin này được lưu để Dịch vụ hiển thị lại cho chính bạn.
          Chúng tôi không kết nối tới ngân hàng của bạn, không bao giờ nhận thông
          tin đăng nhập ngân hàng hay số thẻ, và không chuyển tiền.
        </p>

        <h3>Ảnh hóa đơn bạn đính kèm (tùy chọn)</h3>
        <p>
          Bạn có thể đính kèm một ảnh từ camera hoặc thư viện ảnh vào một giao
          dịch. Ảnh được tải lên qua HTTPS, lưu riêng tư trên máy chủ của chúng
          tôi và chỉ hiển thị cho bạn khi đã đăng nhập. Chúng tôi không phân tích
          ảnh hóa đơn, không dùng cho quảng cáo và không chia sẻ. Ảnh bị xóa khi
          bạn xóa giao dịch hoặc xóa tài khoản.
        </p>

        <h3>Thông báo ngân hàng (tùy chọn, chỉ trên Android)</h3>
        <p>
          Tính năng đồng bộ thông báo ngân hàng ở trạng thái tắt cho tới khi bạn
          bật và cấp quyền "Truy cập thông báo" của Android. Với quyền đó,
          ${appName} chỉ đọc thông báo do các ứng dụng ngân hàng có trong danh sách
          của ứng dụng phát ra, và chỉ sau khi bạn chọn chúng. Từ những thông báo
          đó, chúng tôi đọc tên ứng dụng ngân hàng, tiêu đề, nội dung và thời điểm
          thông báo được gửi.
        </p>
        <p>
          Nội dung này được xử lý ngay trên thiết bị của bạn để nhận diện số tiền,
          chiều giao dịch (tiền vào hay ra) và ghi chú. Tùy thiết lập của bạn, giao
          dịch nhận diện được sẽ tự động lưu hoặc hiện ra để bạn xác nhận trước.
          Chỉ giao dịch bạn lưu — số tiền, chiều, ghi chú, ngày và tên ngân hàng —
          được lưu cùng tài khoản của bạn; nội dung thông báo gốc ở lại trên thiết
          bị, không bao giờ được gửi lên máy chủ của chúng tôi và bị hủy ngay sau
          khi xử lý xong hoặc khi bạn bỏ qua giao dịch đang chờ. Chúng tôi không
          đọc thông báo từ những ứng dụng bạn không chọn, và nội dung thông báo
          không bao giờ được dùng cho quảng cáo hoặc bán.
        </p>
        <p>
          Tính năng được phát hành ở trạng thái tắt trong khi chúng tôi hoàn tất
          bước rà soát bảo vệ dữ liệu. Trước khi đọc bất cứ nội dung nào, bạn sẽ
          thấy màn hình đồng ý trong ứng dụng, giải thích những gì được đọc và
          rằng nội dung gốc ở lại trên thiết bị; bạn có thể rút lại đồng ý bất cứ
          lúc nào trong Hồ sơ, việc này dừng đồng bộ và xóa các mục đang chờ khỏi
          thiết bị.
        </p>

        <h3>Dữ liệu sử dụng và phân tích</h3>
        <p>
          Chúng tôi dùng PostHog để hiểu cách ứng dụng được sử dụng và sửa những
          chỗ còn khó hiểu. PostHog nhận:
        </p>
        <ul>
          <li>
            Sự kiện trong ứng dụng như màn hình được mở và thao tác bạn thực hiện.
            SDK phân tích ghi nhận những sự kiện này tự động.
          </li>
          <li>
            Thông tin kỹ thuật gắn với mỗi sự kiện, như phiên bản ứng dụng, mẫu
            thiết bị, phiên bản hệ điều hành và ngôn ngữ.
          </li>
          <li>Khu vực gần đúng suy ra từ địa chỉ IP của bạn.</li>
          <li>
            Mã người dùng nội bộ khi bạn đã đăng nhập, để chúng tôi phân biệt người
            dùng quay lại với người dùng mới.
          </li>
        </ul>
        <p>
          Chúng tôi không gửi email, tên, số tiền giao dịch, ghi chú hay ngân sách
          của bạn tới PostHog.
        </p>

        <h3>Chẩn đoán và dữ liệu lỗi</h3>
        <p>
          Khi ứng dụng hoặc API gặp lỗi, Sentry nhận thông điệp lỗi, dấu vết ngăn
          xếp và thông tin kỹ thuật của yêu cầu như đường dẫn, mã trạng thái, thời
          gian xử lý và phiên bản ứng dụng. Chúng tôi không chủ động đưa dữ liệu
          tài chính của bạn vào các báo cáo này.
        </p>

        <h3>Thông báo nhắc nhở</h3>
        <p>
          Nhắc nhở hóa đơn được lên lịch ngay trên thiết bị của bạn và nội dung của
          chúng không được gửi lên máy chủ. Chúng tôi chỉ biết bạn có cấp quyền
          thông báo hay không.
        </p>

        <div class="notice">
          <p>
            Chúng tôi không thu thập vị trí chính xác, danh bạ, micro, dữ liệu sức
            khỏe hay mã quảng cáo, và không truy cập ảnh của bạn ngoài ảnh hóa đơn
            bạn chủ động đính kèm. Chúng tôi không dùng SDK quảng cáo và không bán
            dữ liệu cá nhân.
          </p>
        </div>`,
    },
    {
      id: 'how-we-use',
      title: '3. Cách chúng tôi sử dụng thông tin',
      body: `
        <ul>
          <li>Để tạo và bảo vệ tài khoản, và đăng nhập cho bạn.</li>
          <li>Để lưu và hiển thị dữ liệu tài chính bạn nhập.</li>
          <li>
            Để lưu và hiển thị ảnh hóa đơn bạn chủ động đính kèm vào giao dịch.
          </li>
          <li>Để lên lịch nhắc nhở hóa đơn mà bạn bật.</li>
          <li>
            Để nhận diện giao dịch từ thông báo ngân hàng bạn chọn đồng bộ, ngay
            trên thiết bị.
          </li>
          <li>Để hiểu tính năng nào được dùng và cải thiện Dịch vụ.</li>
          <li>Để phát hiện, chẩn đoán và sửa lỗi, cùng các hành vi lạm dụng.</li>
          <li>Để phản hồi yêu cầu hỗ trợ và yêu cầu về quyền riêng tư.</li>
        </ul>
        <p>
          Chúng tôi không dùng thông tin của bạn cho quảng cáo, cho việc lập hồ sơ
          gây ảnh hưởng pháp lý, hay cho các quyết định tự động ảnh hưởng tới quyền
          của bạn.
        </p>`,
    },
    {
      id: 'legal-bases',
      title: '4. Cơ sở pháp lý',
      body: `
        <p>Khi pháp luật về bảo vệ dữ liệu yêu cầu cơ sở pháp lý, chúng tôi dựa vào:</p>
        <ul>
          <li>
            <strong>Thực hiện hợp đồng</strong> — để cung cấp Dịch vụ mà bạn đã
            đăng ký.
          </li>
          <li>
            <strong>Sự đồng ý</strong> — cho thông báo nhắc nhở và, riêng biệt, cho
            quyền truy cập thông báo ngân hàng; bạn có thể rút lại bất cứ lúc nào.
          </li>
          <li>
            <strong>Lợi ích hợp pháp</strong> — để giữ Dịch vụ an toàn, ngăn lạm
            dụng, sửa lỗi và hiểu tính năng nào được dùng.
          </li>
          <li>
            <strong>Nghĩa vụ pháp lý</strong> — khi pháp luật buộc chúng tôi lưu
            hoặc tiết lộ thông tin.
          </li>
        </ul>`,
    },
    {
      id: 'sharing',
      title: '5. Chia sẻ và nhà cung cấp dịch vụ',
      body: `
        <p>
          Chúng tôi chỉ chia sẻ thông tin với các nhà cung cấp giúp chúng tôi vận
          hành Dịch vụ. Họ xử lý thông tin thay chúng tôi và không được phép dùng
          thông tin đó cho quảng cáo của riêng họ.
        </p>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Nhà cung cấp</th>
                <th scope="col">Mục đích</th>
                <th scope="col">Nơi xử lý</th>
              </tr>
            </thead>
            <tbody>${PROVIDER_ROWS_VI}
            </tbody>
          </table>
        </div>
        <h3>Dữ liệu người dùng Google</h3>
        <p>
          Nếu bạn đăng nhập bằng Google, chúng tôi dùng thông tin hồ sơ cơ bản của
          bạn (tên, email và ảnh đại diện) chỉ để tạo và hiển thị tài khoản. Việc
          sử dụng thông tin nhận từ API của Google của chúng tôi tuân theo
          <a href="https://developers.google.com/terms/api-services-user-data-policy" rel="noopener noreferrer">Chính sách dữ liệu người dùng của Dịch vụ API Google</a>,
          bao gồm các yêu cầu về Sử dụng giới hạn (Limited Use). Chúng tôi không
          dùng dữ liệu người dùng Google cho quảng cáo và không chuyển dữ liệu đó
          cho bên thứ ba, trừ khi cần để cung cấp Dịch vụ, tuân thủ pháp luật hoặc
          có sự đồng ý của bạn.
        </p>
        <p>
          Chúng tôi cũng có thể tiết lộ thông tin khi pháp luật yêu cầu, để phản hồi
          yêu cầu hợp pháp, hoặc để bảo vệ quyền, tài sản hay sự an toàn của người
          dùng và của Dịch vụ.
        </p>`,
    },
    {
      id: 'storage-security-retention',
      title: '6. Lưu trữ, bảo mật và thời hạn giữ dữ liệu',
      body: `
        <p>
          Dữ liệu tài khoản và tài chính được lưu trong cơ sở dữ liệu PostgreSQL
          trên AWS. Thông tin đăng nhập Google do Clerk xử lý, còn đăng nhập bằng
          email và mật khẩu do API của chúng tôi xử lý; mật khẩu chỉ được lưu dưới
          dạng băm có muối. Quyền truy cập máy chủ chỉ dành cho người vận hành được
          cấp phép, và mã xác thực trên thiết bị của bạn được giữ trong kho bảo mật
          của hệ điều hành. Các trang công khai của chúng tôi, kể cả trang này, đều
          được phục vụ qua HTTPS.
        </p>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Dữ liệu</th>
                <th scope="col">Thời hạn lưu</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Dữ liệu tài khoản và tài chính</td>
                <td>Trong thời gian tài khoản tồn tại. Bị xóa khi bạn xóa tài khoản.</td>
              </tr>
              <tr>
                <td>Ảnh hóa đơn bạn đính kèm</td>
                <td>
                  Trong thời gian giao dịch tồn tại. Bị xóa khi bạn xóa giao dịch
                  hoặc xóa tài khoản.
                </td>
              </tr>
              <tr>
                <td>Nội dung thông báo ngân hàng gốc</td>
                <td>
                  Ở lại trên thiết bị và bị hủy sau khi xử lý, hoặc khi bạn bỏ qua
                  giao dịch đang chờ, hoặc khi bạn tắt đồng bộ thông báo ngân hàng.
                </td>
              </tr>
              <tr>
                <td>Tài khoản khách (tạm thời)</td>
                <td>Tự động xóa 14 ngày sau khi tài khoản được tạo.</td>
              </tr>
              <tr>
                <td>Bản sao lưu cơ sở dữ liệu đã mã hóa</td>
                <td>Bị ghi đè trong vòng 30 ngày.</td>
              </tr>
              <tr>
                <td>Sự kiện phân tích sản phẩm</td>
                <td>Tối đa 12 tháng.</td>
              </tr>
              <tr>
                <td>Chẩn đoán lỗi</td>
                <td>Tối đa 90 ngày.</td>
              </tr>
              <tr>
                <td>Hồ sơ pháp luật yêu cầu</td>
                <td>Chỉ trong thời hạn pháp luật quy định.</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          Không có phương thức truyền hay lưu trữ nào an toàn tuyệt đối. Chúng tôi
          nỗ lực bảo vệ thông tin của bạn, nhưng không thể bảo đảm an toàn tuyệt
          đối.
        </p>`,
    },
    {
      id: 'your-rights',
      title: '7. Quyền và lựa chọn của bạn',
      body: `
        <p>Tùy nơi bạn sinh sống, bạn có thể có quyền:</p>
        <ul>
          <li>Truy cập và nhận một bản sao thông tin của mình.</li>
          <li>Chỉnh sửa thông tin tài khoản không chính xác.</li>
          <li>Xóa tài khoản và dữ liệu liên quan.</li>
          <li>Rút lại sự đồng ý, ví dụ bằng cách tắt thông báo nhắc nhở.</li>
          <li>
            Dừng đồng bộ thông báo ngân hàng bất cứ lúc nào trong ứng dụng, hoặc thu
            hồi quyền "Truy cập thông báo" của ${appName} trong cài đặt Android.
          </li>
          <li>Từ chối tham gia phân tích sản phẩm.</li>
          <li>Phản đối hoặc hạn chế một số hoạt động xử lý nhất định.</li>
          <li>Khiếu nại tới cơ quan bảo vệ dữ liệu tại địa phương.</li>
        </ul>
        <p>
          Bạn có thể xóa tài khoản ngay trong ứng dụng: Hồ sơ → Xóa tài khoản. Bạn
          cũng có thể dùng
          <a href="${base}/legal/account-deletion">trang xóa tài khoản</a> hoặc gửi
          email tới <a href="mailto:${contactEmail}">${contactEmail}</a> để thực
          hiện bất kỳ quyền nào ở trên, bao gồm yêu cầu bản sao dữ liệu hoặc từ chối
          phân tích. Chúng tôi phản hồi các yêu cầu đã xác minh trong vòng 30 ngày.
        </p>`,
    },
    {
      id: 'children',
      title: '8. Trẻ em',
      body: `
        <p>
          Dịch vụ không hướng tới trẻ em dưới 13 tuổi (hoặc độ tuổi tối thiểu theo
          quy định tại nước bạn). Chúng tôi không cố ý thu thập dữ liệu của trẻ em.
          Nếu bạn cho rằng một trẻ em đã tạo tài khoản, hãy liên hệ và chúng tôi sẽ
          xóa tài khoản đó.
        </p>`,
    },
    {
      id: 'international-transfers',
      title: '9. Chuyển dữ liệu quốc tế',
      body: `
        <p>
          Nhà cung cấp của chúng tôi có thể xử lý thông tin tại quốc gia khác với
          nơi bạn sống, bao gồm Hoa Kỳ và Úc. Khi cần, chúng tôi dựa vào các biện
          pháp bảo vệ phù hợp cho việc chuyển dữ liệu đó, chẳng hạn điều khoản hợp
          đồng tiêu chuẩn.
        </p>`,
    },
    {
      id: 'changes',
      title: '10. Thay đổi chính sách',
      body: `
        <p>
          Chúng tôi có thể cập nhật Chính sách quyền riêng tư này. Nếu có thay đổi
          quan trọng, chúng tôi sẽ cập nhật ngày ở đầu trang và, khi phù hợp, thông
          báo trong ứng dụng trước khi thay đổi có hiệu lực.
        </p>`,
    },
    {
      id: 'contact',
      title: '11. Liên hệ',
      body: `
        <p>
          ${operatorName}, ${country} —
          <a href="mailto:${contactEmail}">${contactEmail}</a>. Chúng tôi cố gắng
          phản hồi các câu hỏi về quyền riêng tư trong vòng 30 ngày.
        </p>`,
    },
  ];

  return {
    title: 'Chính sách quyền riêng tư',
    description: `Cách ${appName} thu thập, sử dụng, chia sẻ và xóa thông tin của bạn.`,
    intro: `Chính sách này giải thích ${appName} thu thập gì, vì sao cần, ai xử lý
      và cách bạn xóa dữ liệu — bằng ngôn ngữ dễ hiểu.`,
    glance: [
      [
        'Chúng tôi thu thập gì',
        'Thông tin tài khoản và dữ liệu tài chính bạn nhập.',
      ],
      [
        'Chúng tôi không bao giờ thu thập',
        'Thông tin đăng nhập ngân hàng, số thẻ, danh bạ hay mã quảng cáo.',
      ],
      ['Ai xử lý', 'Clerk, Google, AWS, Expo, PostHog và Sentry.'],
      ['Cách xóa', 'Trong ứng dụng qua Hồ sơ → Xóa tài khoản, hoặc qua email.'],
    ],
    sections,
  };
}

export function termsDocumentVi(ctx: LegalTextContext): LegalDocumentContent {
  const { appName, operatorName, contactEmail, country, base } = ctx;

  const sections: LegalSection[] = [
    {
      id: 'the-service',
      title: '1. Dịch vụ',
      body: `
        <p>
          Điều khoản dịch vụ này ("Điều khoản") điều chỉnh việc bạn sử dụng ứng
          dụng di động và API ${appName} ("Dịch vụ"), do ${operatorName} ("chúng
          tôi") vận hành. Khi tạo tài khoản hoặc sử dụng Dịch vụ, bạn đồng ý với
          các Điều khoản này.
        </p>
        <p>
          ${appName} là công cụ ghi chép tài chính cá nhân, cho phép bạn ghi lại ví,
          giao dịch, ngân sách và nhắc nhở hóa đơn, đồng thời xem tổng hợp dựa trên
          thông tin bạn nhập.
        </p>
        <div class="notice">
          <p>
            ${appName} không phải ngân hàng, dịch vụ thanh toán hay cố vấn tài chính
            được cấp phép. Số dư và thống kê chỉ được tính từ thông tin bạn nhập và
            có thể chưa đầy đủ hoặc chưa chính xác. Không nội dung nào trong Dịch vụ
            là lời khuyên về tài chính, thuế, pháp lý hay đầu tư.
          </p>
        </div>`,
    },
    {
      id: 'accounts',
      title: '2. Tài khoản',
      body: `
        <ul>
          <li>Bạn phải cung cấp thông tin tài khoản chính xác.</li>
          <li>
            Bạn có trách nhiệm giữ an toàn quyền truy cập email và tài khoản Google
            của mình. Không chia sẻ tài khoản hay thông tin đăng nhập với người
            khác.
          </li>
          <li>
            Bạn phải từ 13 tuổi trở lên (hoặc độ tuổi tối thiểu theo quy định tại
            nước bạn).
          </li>
          <li>Mỗi tài khoản dành cho một người hoặc một tổ chức.</li>
        </ul>`,
    },
    {
      id: 'acceptable-use',
      title: '3. Sử dụng được phép',
      body: `
        <p>Bạn đồng ý không:</p>
        <ul>
          <li>Sử dụng Dịch vụ cho hoạt động trái pháp luật, gian lận hoặc lạm dụng.</li>
          <li>Tìm cách truy cập dữ liệu của người dùng khác hoặc vượt qua xác thực.</li>
          <li>Dò quét, gây gián đoạn Dịch vụ hoặc hạ tầng của Dịch vụ.</li>
          <li>
            Dịch ngược hay sao chép Dịch vụ, trừ khi pháp luật cho phép.
          </li>
        </ul>`,
    },
    {
      id: 'your-content',
      title: '4. Nội dung của bạn',
      body: `
        <p>
          Bạn giữ quyền sở hữu với dữ liệu mình nhập. Bạn cấp cho chúng tôi quyền
          hạn chế để lưu, xử lý và hiển thị nội dung đó duy nhất nhằm vận hành Dịch
          vụ cho bạn. Chúng tôi không dùng dữ liệu tài chính của bạn cho quảng cáo
          và không bán chúng.
        </p>`,
    },
    {
      id: 'fees',
      title: '5. Phí',
      body: `
        <p>
          Dịch vụ cốt lõi hiện miễn phí. Nếu sau này có tính năng trả phí, chúng tôi
          sẽ hiển thị giá và điều kiện trước khi thu tiền, và bạn sẽ tự chọn có dùng
          hay không. Có thể áp dụng thêm điều khoản thanh toán của cửa hàng ứng
          dụng.
        </p>`,
    },
    {
      id: 'third-party-services',
      title: '6. Dịch vụ của bên thứ ba',
      body: `
        <p>
          Việc đăng nhập do Clerk cung cấp và, nếu bạn chọn, do Google cung cấp.
          Việc phân phối và cập nhật ứng dụng có thể liên quan tới Expo và Google
          Play. Việc bạn dùng các dịch vụ đó cũng chịu điều khoản và chính sách
          riêng tư của họ. Chúng tôi không chịu trách nhiệm với các dịch vụ bên thứ
          ba mà chúng tôi không kiểm soát.
        </p>`,
    },
    {
      id: 'availability',
      title: '7. Tính khả dụng và thay đổi',
      body: `
        <p>
          Chúng tôi cố gắng duy trì Dịch vụ, nhưng Dịch vụ được cung cấp trên cơ sở
          "nguyên trạng" và "theo khả năng sẵn có". Chúng tôi có thể thay đổi, tạm
          ngừng hoặc dừng tính năng và sẽ nỗ lực hợp lý để thông báo các thay đổi
          quan trọng. Hãy tự lưu giữ những gì bạn không thể mất.
        </p>`,
    },
    {
      id: 'limitation-of-liability',
      title: '8. Giới hạn trách nhiệm',
      body: `
        <p>
          Trong phạm vi tối đa pháp luật cho phép, ${operatorName} không chịu trách
          nhiệm với các tổn thất gián tiếp, ngẫu nhiên hay hệ quả, hoặc tổn thất phát
          sinh từ quyết định bạn đưa ra dựa trên thông tin trong Dịch vụ. Không nội
          dung nào trong Điều khoản loại trừ trách nhiệm mà pháp luật không cho phép
          loại trừ, bao gồm quyền lợi người tiêu dùng bắt buộc của bạn.
        </p>`,
    },
    {
      id: 'termination',
      title: '9. Chấm dứt và xóa tài khoản',
      body: `
        <p>
          Bạn có thể ngừng sử dụng Dịch vụ bất cứ lúc nào và xóa tài khoản trong ứng
          dụng (Hồ sơ → Xóa tài khoản) hoặc qua
          <a href="${base}/legal/account-deletion">trang xóa tài khoản</a>. Chúng
          tôi có thể tạm ngừng các tài khoản vi phạm Điều khoản hoặc gây rủi ro bảo
          mật.
        </p>`,
    },
    {
      id: 'privacy',
      title: '10. Quyền riêng tư',
      body: `
        <p>
          <a href="${base}/legal/privacy">Chính sách quyền riêng tư</a> của chúng
          tôi giải thích cách xử lý thông tin cá nhân và là một phần của Điều khoản
          này.
        </p>`,
    },
    {
      id: 'governing-law',
      title: '11. Luật áp dụng',
      body: `
        <p>
          Điều khoản này được điều chỉnh bởi pháp luật ${country}, không xét tới các
          quy tắc xung đột pháp luật. Tranh chấp sẽ do tòa án có thẩm quyền của
          ${country} giải quyết, trừ khi pháp luật bảo vệ người tiêu dùng bắt buộc
          tại nước bạn cho phép bạn khởi kiện tại địa phương.
        </p>`,
    },
    {
      id: 'changes',
      title: '12. Thay đổi Điều khoản',
      body: `
        <p>
          Chúng tôi có thể cập nhật Điều khoản này. Việc tiếp tục sử dụng sau khi cập
          nhật nghĩa là bạn chấp nhận Điều khoản đã sửa. Ngày ở đầu trang cho biết
          phiên bản mới nhất.
        </p>`,
    },
    {
      id: 'contact',
      title: '13. Liên hệ',
      body: `
        <p>
          Câu hỏi về Điều khoản:
          <a href="mailto:${contactEmail}">${contactEmail}</a>.
        </p>`,
    },
  ];

  return {
    title: 'Điều khoản dịch vụ',
    description: `Các điều khoản điều chỉnh việc bạn sử dụng ${appName}.`,
    intro: `Quy tắc khi dùng ${appName}: Dịch vụ làm gì, chúng tôi mong gì ở bạn và
      tranh chấp được giải quyết thế nào.`,
    glance: [
      ['Chi phí', 'Ứng dụng cốt lõi dùng miễn phí.'],
      ['Dữ liệu của bạn', 'Bạn giữ quyền sở hữu dữ liệu mình nhập.'],
      ['Không phải ngân hàng', 'Không chuyển tiền và không tư vấn tài chính.'],
      ['Hỗ trợ', `Gửi email tới ${contactEmail} nếu có câu hỏi về Điều khoản.`],
    ],
    sections,
  };
}

export function accountDeletionDocumentVi(
  ctx: LegalTextContext,
): LegalDocumentContent {
  const { appName, operatorName, contactEmail } = ctx;

  const sections: LegalSection[] = [
    {
      id: 'delete-in-the-app',
      title: 'Xóa trong ứng dụng (khuyến nghị)',
      body: `
        <p>
          Bạn có thể xóa vĩnh viễn tài khoản ${appName} và dữ liệu gắn với tài khoản
          bất cứ lúc nào. Không mất phí và không cần liên hệ bộ phận hỗ trợ trước.
        </p>
        <ol>
          <li>Mở ${appName} và đăng nhập.</li>
          <li>Vào tab <strong>Hồ sơ</strong>.</li>
          <li>
            Cuộn tới mục <strong>Tài khoản</strong> và nhấn
            <strong>Xóa tài khoản</strong>.
          </li>
          <li>Xác nhận việc xóa.</li>
        </ol>
        <p>
          Bạn sẽ được đăng xuất và tài khoản bị xóa ngay lập tức. Ví, giao dịch,
          danh mục, ngân sách và nhắc nhở cũng bị xóa theo bằng cơ chế xóa dây
          chuyền.
        </p>`,
    },
    {
      id: 'delete-without-the-app',
      title: 'Xóa mà không cần ứng dụng',
      body: `
        <p>
          Nếu không thể đăng nhập, hãy gửi email tới
          <a href="mailto:${contactEmail}?subject=Account%20deletion%20request">
            ${contactEmail}</a>
          từ chính địa chỉ email đã đăng ký với tài khoản, với tiêu đề
          "Account deletion request". Chúng tôi sẽ xác minh quyền sở hữu và hoàn tất
          việc xóa trong vòng 30 ngày.
        </p>
        <p>
          Cũng có thể dùng địa chỉ này để hỏi dữ liệu nào gắn với tài khoản của bạn
          hoặc yêu cầu xóa dữ liệu mà bạn cho rằng vẫn còn liên kết tới mình.
        </p>`,
    },
    {
      id: 'what-is-deleted',
      title: 'Những gì bị xóa',
      body: `
        <ul>
          <li>
            Hồ sơ tài khoản: email, tên hiển thị, ảnh đại diện và mã định danh xác
            thực.
          </li>
          <li>Toàn bộ ví và số dư bạn đã tạo.</li>
          <li>Toàn bộ giao dịch, ghi chú và ảnh hóa đơn đính kèm.</li>
          <li>Toàn bộ danh mục, ngân sách và nhắc nhở hóa đơn.</li>
          <li>Giao dịch lưu từ thông báo ngân hàng, như mọi giao dịch khác.</li>
          <li>
            Các mục đồng bộ ngân hàng đang chờ và bản ghi đồng ý trên thiết bị khi
            bạn xóa tài khoản ngay trong ứng dụng.
          </li>
          <li>Mọi phiên đăng nhập còn hiệu lực của tài khoản.</li>
        </ul>
        <p>
          Việc xóa là vĩnh viễn. Dữ liệu tài chính đã xóa không thể khôi phục, nên
          hãy xuất dữ liệu bạn cần trước khi xác nhận.
        </p>`,
    },
    {
      id: 'what-is-retained',
      title: 'Những gì có thể được giữ lại',
      body: `
        <p>
          Các bản sao lưu cơ sở dữ liệu đã mã hóa có thể tồn tại tối đa 30 ngày
          trước khi bị ghi đè. Sự kiện phân tích sản phẩm được gắn với một mã ngẫu
          nhiên thay vì danh tính của bạn và được giữ tối đa 12 tháng; sau khi tài
          khoản bị xóa, chúng không còn liên kết được với bạn. Chẩn đoán lỗi được
          giữ tối đa 90 ngày. Chúng tôi cũng có thể giữ lại một số hồ sơ tối thiểu
          nếu pháp luật yêu cầu, ví dụ để phòng chống gian lận hoặc nghĩa vụ thuế.
        </p>`,
    },
    {
      id: 'google-sign-in',
      title: 'Nếu bạn đăng nhập bằng Google',
      body: `
        <p>
          Xóa tài khoản ${appName} sẽ xóa hồ sơ và dữ liệu chúng tôi đang giữ. Việc
          này không xóa tài khoản Google của bạn. Để thu hồi quyền truy cập của
          ${appName} vào tài khoản Google, hãy vào
          <a href="https://myaccount.google.com/permissions" rel="noopener noreferrer">Quyền truy cập tài khoản Google</a>
          và gỡ quyền của ${appName}.
        </p>`,
    },
    {
      id: 'questions',
      title: 'Câu hỏi',
      body: `
        <p>
          Liên hệ ${operatorName} tại
          <a href="mailto:${contactEmail}">${contactEmail}</a> nếu bạn cần hỗ trợ
          việc xóa hoặc muốn biết dữ liệu nào gắn với tài khoản của bạn.
        </p>`,
    },
  ];

  return {
    title: 'Xóa tài khoản của bạn',
    description: `Cách xóa vĩnh viễn tài khoản ${appName} và dữ liệu gắn với tài khoản.`,
    intro: `Bạn có thể xóa tài khoản ${appName} và dữ liệu gắn với tài khoản bất cứ
      lúc nào, không cần liên hệ bộ phận hỗ trợ trước.`,
    glance: [
      ['Trong ứng dụng', 'Hồ sơ → Xóa tài khoản.'],
      ['Qua email', `${contactEmail}, tiêu đề "Account deletion request".`],
      ['Kết quả', 'Tài khoản và dữ liệu tài chính bị xóa ngay lập tức.'],
      ['Bản sao lưu', 'Bản sao đã mã hóa bị ghi đè trong vòng 30 ngày.'],
    ],
    sections,
  };
}
