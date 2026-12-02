import { Link } from 'react-router-dom';

type LegalPageKind = 'terms' | 'privacy';

export default function LegalPage({ page, isSignedIn }: { page: LegalPageKind; isSignedIn: boolean }) {
  const isTerms = page === 'terms';
  const title = isTerms ? 'Điều Khoản Dịch Vụ' : 'Chính Sách Bảo Mật';

  return <main className="legal-screen">
    <article className="legal-card">
      <header className="legal-header">
        <Link className="legal-brand" to={isSignedIn ? '/' : '/login'} aria-label="FoxLabs — về trang chủ">FoxLabs</Link>
        <nav aria-label="Tài liệu pháp lý">
          <Link className={isTerms ? 'active' : ''} to="/terms">Điều khoản</Link>
          <Link className={!isTerms ? 'active' : ''} to="/privacy">Bảo mật</Link>
        </nav>
      </header>

      <div className="legal-content">
        <div className="eyebrow">FOXLABS · STUDENT SPACE</div>
        <h1>{title}</h1>
        <p className="legal-updated">Ngày hiệu lực: 02/12/2026</p>

        {isTerms ? <>
          <p>Điều khoản này áp dụng khi bạn truy cập hoặc sử dụng FoxLabs Student Space, dịch vụ hỗ trợ Ban cán sự quản lý lớp học, danh sách sinh viên và thông tin quỹ lớp. Khi tạo tài khoản, bạn cần xác nhận đã đọc và đồng ý với Điều Khoản Dịch Vụ và Chính Sách Bảo Mật.</p>

          <h2>1. Tài khoản</h2>
          <p>Bạn cần cung cấp thông tin chính xác, giữ an toàn cho mật khẩu và chịu trách nhiệm về hoạt động diễn ra qua tài khoản của mình. Nếu nghi ngờ tài khoản bị sử dụng trái phép, hãy liên hệ với chúng tôi để được hỗ trợ.</p>

          <h2>2. Sử dụng dịch vụ</h2>
          <p>Bạn chỉ được sử dụng FoxLabs cho mục đích quản lý lớp học hợp pháp. Không được truy cập trái phép vào tài khoản hoặc dữ liệu của người khác, phá hoại dịch vụ, hoặc sử dụng dịch vụ theo cách vi phạm pháp luật hay quyền của người khác.</p>

          <h2>3. Dữ liệu lớp học</h2>
          <p>Bạn chịu trách nhiệm về tính chính xác và việc sử dụng dữ liệu do mình thêm, nhập hoặc xuất. Chỉ thêm dữ liệu học sinh, sinh viên khi bạn có thẩm quyền và đã thực hiện các thông báo, xin phép hoặc có căn cứ phù hợp theo quy định áp dụng. Hãy giới hạn dữ liệu ở mức cần thiết cho việc quản lý lớp.</p>

          <h2>4. Tính sẵn sàng và thay đổi</h2>
          <p>Chúng tôi có thể cập nhật hoặc tạm ngưng một phần dịch vụ để bảo trì, bảo mật hoặc cải thiện sản phẩm. Chúng tôi sẽ cố gắng hạn chế gián đoạn, nhưng không cam kết dịch vụ luôn hoạt động liên tục hoặc không có lỗi.</p>

          <h2>5. Liên hệ</h2>
          <p>Đơn vị vận hành: Nguyễn Phạm Quang Phương. Nếu có câu hỏi về điều khoản, hãy gửi email tới <a href="mailto:phuongga84.dtr@gmail.com">phuongga84.dtr@gmail.com</a>.</p>
        </> : <>
          <p>Chính sách này giải thích cách FoxLabs thu thập, sử dụng và bảo vệ thông tin khi bạn dùng dịch vụ quản lý lớp học tại Việt Nam. Đơn vị vận hành: Nguyễn Phạm Quang Phương.</p>

          <h2>1. Thông tin được xử lý</h2>
          <ul>
            <li><strong>Tài khoản:</strong> họ tên, tên đăng nhập, email và mật khẩu (mật khẩu được lưu dưới dạng mã băm, không lưu dưới dạng văn bản đọc được).</li>
            <li><strong>Lớp và sinh viên:</strong> tên lớp; mã sinh viên, họ tên, ngày sinh và các thông tin tùy chọn như địa chỉ, số điện thoại, email, giới tính, dân tộc, chức vụ.</li>
            <li><strong>Quỹ lớp:</strong> thông tin quỹ, khoản thu/chi, đợt đóng quỹ và trạng thái đóng góp do người dùng nhập.</li>
            <li><strong>Trên thiết bị của bạn:</strong> trình duyệt lưu phiên đăng nhập và tùy chọn giao diện sáng/tối bằng bộ nhớ localStorage.</li>
          </ul>

          <h2>2. Mục đích sử dụng</h2>
          <p>Thông tin được dùng để tạo và xác thực tài khoản, cung cấp tính năng quản lý lớp và quỹ, phân quyền truy cập, lưu tùy chọn giao diện và hỗ trợ khi bạn liên hệ. Chúng tôi không yêu cầu nhập dữ liệu sinh viên không cần thiết cho các chức năng này.</p>

          <h2>3. Dữ liệu của học sinh, sinh viên</h2>
          <p>Người dùng có thể nhập thông tin của người khác, bao gồm cả học sinh, sinh viên chưa thành niên. Người nhập dữ liệu chịu trách nhiệm bảo đảm mình có thẩm quyền, đã thông báo và có sự đồng ý hoặc căn cứ xử lý phù hợp theo quy định áp dụng. Nếu bạn là học sinh, sinh viên hoặc phụ huynh/người giám hộ và có yêu cầu liên quan đến dữ liệu, hãy liên hệ chúng tôi qua email bên dưới.</p>

          <h2>4. Lưu trữ và nhà cung cấp dịch vụ</h2>
          <p>Dữ liệu dịch vụ được lưu trong cơ sở dữ liệu MongoDB; ứng dụng chạy trên máy chủ AWS. Các nhà cung cấp này hỗ trợ lưu trữ và vận hành dịch vụ.</p>

          <h2>5. Quyền truy cập và yêu cầu xử lý dữ liệu</h2>
          <p>Bạn có thể yêu cầu truy cập, sửa, xóa hoặc hỏi về thông tin liên quan đến mình bằng cách gửi email tới <a href="mailto:phuongga84.dtr@gmail.com">phuongga84.dtr@gmail.com</a>. Chúng tôi có thể cần xác minh danh tính và sẽ xem xét yêu cầu theo quy định áp dụng. Nếu bạn nhập thông tin của người khác, hãy chuyển yêu cầu của họ cho người vận hành khi cần.</p>

          <h2>6. Bảo vệ thông tin</h2>
          <p>Chúng tôi áp dụng các biện pháp kỹ thuật và tổ chức phù hợp để hạn chế truy cập trái phép. Mật khẩu tài khoản được mã hóa một chiều trước khi lưu; phiên đăng nhập được dùng để xác thực các yêu cầu tới dịch vụ. Không có biện pháp truyền hoặc lưu dữ liệu nào bảo đảm an toàn tuyệt đối, vì vậy bạn cũng cần bảo vệ thiết bị và thông tin đăng nhập của mình.</p>

          <h2>7. Cập nhật chính sách</h2>
          <p>Chính sách có thể được cập nhật khi dịch vụ hoặc quy định thay đổi. Phiên bản hiện hành sẽ được đăng tại trang này. Nếu có câu hỏi hoặc yêu cầu, liên hệ Nguyễn Phạm Quang Phương qua <a href="mailto:phuongga84.dtr@gmail.com">phuongga84.dtr@gmail.com</a>.</p>
        </>}
      </div>

      <footer className="legal-footer">
        <span>© 2026 FoxLabs</span>
        <div>{isSignedIn ? <Link to="/">Quay lại ứng dụng</Link> : <><Link to="/register">Tạo tài khoản</Link><Link to="/login">Đăng nhập</Link></>}</div>
      </footer>
    </article>
  </main>;
}
