import { useLayoutEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

function Screenshot({ file, alt, width = 780, height = 1688 }) {
  return (
    <img
      src={`/guide/bank-link/${file}`}
      alt={alt}
      width={width}
      height={height}
      loading="lazy"
      className="mx-auto h-auto w-full max-w-[330px] rounded-2xl border border-gray-200"
    />
  );
}

export default function BankLinkGuide() {
  const header = useRef(null);

  useLayoutEffect(() => {
    header.current.scrollIntoView({ block: "start" });
  }, []);

  return (
    <article className="mx-auto max-w-xl space-y-5 pb-24 text-[15px] leading-6 text-gray-700 md:pb-8">
      <header ref={header} className="flex scroll-mt-4 items-center gap-3 md:scroll-mt-6">
        <Link
          to="/bank-link"
          aria-label="Quay lại Liên kết ngân hàng"
          className="shrink-0 rounded-xl bg-white p-3 text-blue-700 shadow-sm hover:bg-blue-50"
        >
          <ArrowLeft size={20} />
        </Link>
        <h1 className="text-xl font-bold leading-7 text-gray-800">Hướng dẫn phụ huynh liên kết ngân hàng MB</h1>
      </header>

      <div className="space-y-4 rounded-3xl border border-white/60 bg-white/90 p-4 shadow-sm sm:p-6">
        <p>Trích nợ tự động nghĩa là ngân hàng trừ tiền ăn của con trực tiếp từ tài khoản MB của phụ huynh. Sau khi liên kết, cách thanh toán này áp dụng khi chọn trích nợ lúc đặt món online hoặc khi con quẹt thẻ tại quầy. Tiền ăn sẽ được trừ từ tài khoản MB thay cho số dư ví.</p>
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-950"><strong>Phí đăng ký là 1.100đ.</strong> Ngân hàng chỉ trừ phí này <strong>một lần</strong>, vào lần đăng ký thành công đầu tiên.</p>
        <p>Trước khi bắt đầu, phụ huynh cần chuẩn bị:</p>
        <ul className="list-disc space-y-2 pl-5 marker:font-semibold marker:text-blue-600">
          <li>Số tài khoản MB.</li>
          <li>CCCD của chủ tài khoản.</li>
          <li>Điện thoại đang dùng số đã đăng ký với MB để nhận mã xác nhận (OTP).</li>
        </ul>
      </div>

      <section className="space-y-4 rounded-3xl border border-white/60 bg-white/90 p-4 shadow-sm sm:p-6">
        <h2 className="text-lg font-bold text-gray-900">Cách liên kết ngân hàng</h2>
        <h3 className="pt-2 text-base font-bold text-blue-700">1. Mở mục Liên kết ngân hàng</h3>
        <p>Tại trang chủ trên điện thoại, chạm vào nút tròn có logo <strong>KIDO</strong> ở góc dưới bên phải. Chạm vào <strong>biểu tượng ngân hàng</strong> bên cạnh dòng <strong>Liên kết ngân hàng</strong>, ngay phía trên <strong>Đăng xuất</strong>. Trên máy tính, chọn <strong>Liên kết ngân hàng</strong> ở cột bên trái.</p>
        <Screenshot file="01-home-entry.png" alt="Menu trang chủ với biểu tượng ngân hàng ngay trên nút Đăng xuất" />
        <h3 className="pt-2 text-base font-bold text-blue-700">2. Điền thông tin của chủ tài khoản</h3>
        <p>Nhập số tài khoản, tên chủ tài khoản, số CCCD và số điện thoại đúng như đã đăng ký với MB. Có thể bỏ trống ô <strong>Email</strong>.</p>
        <p>Hai hình dưới đây minh họa biểu mẫu trước và sau khi điền. Phụ huynh hãy dùng thông tin của mình.</p>
        <Screenshot file="02-form-empty.png" alt="Biểu mẫu liên kết với MB khi chưa điền thông tin" height={2280} />
        <Screenshot file="03-form-filled.png" alt="Ví dụ điền thông tin bằng số tài khoản MB" height={2280} />
        <h3 className="pt-2 text-base font-bold text-blue-700">3. Đọc và đồng ý với điều khoản</h3>
        <p>Cuộn xuống cuối biểu mẫu, kiểm tra phí đăng ký rồi chạm vào ô vuông hoặc tên điều khoản màu xanh. <strong>Điều khoản EPAY chỉ hiện khi làm thủ tục liên kết.</strong> Nút <strong>Hướng dẫn</strong> chỉ mở phần hướng dẫn sử dụng.</p>
        <Screenshot file="03b-terms-required.png" alt="Ô đồng ý chưa được đánh dấu nên chưa thể bấm Liên kết ngân hàng" width={660} height={668} />
        <p>Đọc và <strong>cuộn đến cuối phần điều khoản</strong> để có thể bấm <strong>Tôi đã đọc và đồng ý</strong>. Chỉ bấm nút này nếu phụ huynh đồng ý với điều khoản và phí đăng ký. Nếu bấm <strong>Đóng</strong>, ô đồng ý vẫn để trống.</p>
        <Screenshot file="04-terms-modal.png" alt="Cuối phần điều khoản EPAY có nút Tôi đã đọc và đồng ý" />
        <h3 className="pt-2 text-base font-bold text-blue-700">4. Gửi yêu cầu liên kết</h3>
        <p>Khi trở lại biểu mẫu, kiểm tra ô đồng ý đã có dấu tích, rồi bấm <strong>Liên kết ngân hàng</strong>.</p>
        <Screenshot file="04b-terms-accepted.png" alt="Ô đã được đánh dấu và nút Liên kết ngân hàng đã sáng lên" width={660} height={572} />
        <h3 className="pt-2 text-base font-bold text-blue-700">5. Nhập mã OTP</h3>
        <p>Tại màn hình <strong>Xác nhận liên kết</strong>, xem <strong>số lần nhập OTP còn lại</strong> và <strong>thời gian còn lại</strong>. Nhập mã ngân hàng vừa gửi rồi bấm <strong>Xác nhận OTP</strong>. Số lần và thời gian trong hình chỉ là ví dụ.</p>
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-950"><strong>Không chia sẻ mã OTP với bất kỳ ai</strong>, kể cả người tự xưng là nhân viên hỗ trợ.</p>
        <Screenshot file="05-otp.png" alt="Màn hình nhập OTP hiển thị số lần nhập và thời gian còn lại" />
        <p>Nếu mã hết hạn hoặc nhập sai hết số lần cho phép, hãy làm lại yêu cầu liên kết từ bước điền thông tin để nhận mã mới.</p>
        <Screenshot file="06-otp-error-expired.png" alt="Thông báo OTP hết hạn và biểu mẫu để đăng ký lại" height={2360} />
        <h3 className="pt-2 text-base font-bold text-blue-700">6. Kiểm tra kết quả</h3>
        <p>Khi thấy <strong>Đã liên kết ngân hàng</strong>, hãy kiểm tra tên chủ tài khoản và bốn số cuối hiển thị bên cạnh <strong>MB Bank</strong>.</p>
        <Screenshot file="07-linked.png" alt="Liên kết thành công với tài khoản MB có bốn số cuối 1234" />
      </section>

      <section className="space-y-4 rounded-3xl border border-white/60 bg-white/90 p-4 shadow-sm sm:p-6">
        <h2 className="text-lg font-bold text-gray-900">Cách liên kết ví ZaloPay</h2>
        <ol className="list-decimal space-y-2 pl-5 marker:font-semibold marker:text-blue-600">
          <li>Mở <strong>Liên kết ngân hàng</strong> và chọn <strong>Ví ZaloPay</strong>.</li>
          <li>Nhập tên chủ ví, số CCCD và số điện thoại đúng như đã đăng ký với ZaloPay. Đọc và đồng ý điều khoản, rồi bấm <strong>Liên kết ví ZaloPay</strong>.</li>
          <li>Trên điện thoại, bấm <strong>Mở ứng dụng ZaloPay</strong>. Trên máy tính, bấm <strong>Mở trang quét mã QR</strong> rồi quét mã bằng ứng dụng ZaloPay.</li>
          <li>Xác nhận trong ứng dụng ZaloPay, sau đó quay lại trang này và đợi thông báo <strong>Đã liên kết ví ZaloPay</strong>.</li>
        </ol>
      </section>

      <section className="space-y-4 rounded-3xl border border-white/60 bg-white/90 p-4 shadow-sm sm:p-6">
        <h2 className="text-lg font-bold text-gray-900">Thanh toán sau khi liên kết</h2>
        <ul className="list-disc space-y-2 pl-5 marker:font-semibold marker:text-blue-600">
          <li><strong>Đặt món online</strong> — Chọn <strong>Trích nợ tài khoản ngân hàng</strong>, kiểm tra bốn số cuối và số tiền, rồi bấm nút trích nợ ở cuối màn hình.</li>
          <li><strong>Quẹt thẻ tại quầy</strong> — Khi con quẹt thẻ để thanh toán tại căn tin, tiền ăn được trừ từ tài khoản MB đã liên kết của phụ huynh.</li>
        </ul>
        <p>Khi đặt món online, hãy xem thông báo trên màn hình để biết cần làm gì tiếp theo.</p>
        <h3 className="pt-2 text-base font-bold text-blue-700">Đang chờ ngân hàng xác nhận</h3>
        <p>Ghi lại mã đơn và <strong>không đặt lại đơn hoặc trả thêm tiền</strong> trong lúc chờ. Nếu phải chờ lâu, hãy kiểm tra kết quả trong mục <strong>Lịch sử</strong>.</p>
        <Screenshot file="11-payment-pending.png" alt="Đơn CT-0123 đang chờ ngân hàng xác nhận" height={2400} />
        <h3 className="pt-2 text-base font-bold text-blue-700">Thanh toán thành công</h3>
        <p>Ngân hàng đã trừ tiền. Bấm <strong>OK</strong>. Con không cần trả thêm tiền tại quầy.</p>
        <Screenshot file="12-payment-success.png" alt="Thông báo thanh toán thành công kèm mã đơn" height={2400} />
        <h3 className="pt-2 text-base font-bold text-blue-700">Trích nợ ngân hàng thất bại</h3>
        <p>Đơn đã được lưu. Hãy cho con biết mã đơn để <strong>trả tiền mặt tại quầy căn tin</strong>. Không cần đặt lại món.</p>
        <Screenshot file="13-payment-failed.png" alt="Thông báo trích nợ thất bại và hướng dẫn trả tiền mặt tại căn tin" height={2400} />
      </section>

      <section className="space-y-4 rounded-3xl border border-white/60 bg-white/90 p-4 shadow-sm sm:p-6">
        <h2 className="text-lg font-bold text-gray-900">Hủy liên kết</h2>
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-950"><strong>Không thể hủy khi còn giao dịch đang chờ ngân hàng xác nhận.</strong> Hãy đợi tất cả giao dịch có kết quả rồi thực hiện các bước sau.</p>
        <ol className="list-decimal space-y-2 pl-5 marker:font-semibold marker:text-blue-600">
          <li>Mở <strong>Liên kết ngân hàng</strong>, kiểm tra tên và bốn số cuối rồi bấm <strong>Hủy liên kết</strong>.</li>
          <li>Bấm <strong>Xác nhận hủy</strong> để tiếp tục. Nếu muốn giữ liên kết, bấm <strong>Quay lại</strong>.</li>
          <li>Tại màn hình <strong>Xác nhận hủy liên kết</strong>, nhập mã OTP ngân hàng vừa gửi và bấm <strong>Xác nhận OTP</strong>. Đợi thông báo <strong>Đã hủy liên kết ngân hàng</strong>.</li>
        </ol>
        <Screenshot file="08-unlink-confirm.png" alt="Kiểm tra tài khoản trước khi bấm Xác nhận hủy" />
        <Screenshot file="09-unlink-otp.png" alt="Nhập OTP để xác nhận hủy liên kết" />
      </section>

      <section className="space-y-4 rounded-3xl border border-white/60 bg-white/90 p-4 shadow-sm sm:p-6">
        <h2 className="text-lg font-bold text-gray-900">Câu hỏi thường gặp</h2>
        <h3 className="pt-2 font-bold text-gray-900">Chưa nhận được OTP thì làm gì?</h3>
        <p>Kiểm tra điện thoại đang dùng đúng số đã đăng ký với MB và có sóng. Nếu vẫn chưa nhận được mã, bấm <strong>Không nhận được mã? Làm lại</strong> rồi thực hiện lại yêu cầu liên kết hoặc hủy liên kết.</p>
        <h3 className="pt-2 font-bold text-gray-900">Nhập sai OTP có thể thử lại không?</h3>
        <p>Có, nếu mã còn hạn và còn lượt nhập. Kiểm tra lại mã trước khi nhập. Nếu hết hạn hoặc hết lượt, hãy làm lại yêu cầu để nhận mã mới.</p>
        <h3 className="pt-2 font-bold text-gray-900">Muốn đổi sang tài khoản MB khác thì làm thế nào?</h3>
        <p>Hủy liên kết hiện tại. Khi có thông báo hủy thành công, hãy liên kết lại bằng tài khoản mới.</p>
        <h3 className="pt-2 font-bold text-gray-900">Cần hỗ trợ thêm?</h3>
        <p>Gọi EPAY theo số <a className="break-words font-semibold text-blue-700 underline" href="tel:19006470">19006470</a> hoặc gửi email đến <a className="break-words font-semibold text-blue-700 underline" href="mailto:support@vnptepay.com.vn">support@vnptepay.com.vn</a>.</p>
        <details className="space-y-3 border-t border-gray-200 pt-4">
          <summary className="cursor-pointer font-semibold text-blue-700">Xem lại phần Hướng dẫn trong ứng dụng</summary>
          <p>Trên màn hình <strong>Liên kết ngân hàng</strong>, bấm <strong>Hướng dẫn</strong> ở góc trên bên phải và cuộn xuống để đọc tiếp.</p>
          <Screenshot file="10-guide.png" alt="Trang hướng dẫn với phí đăng ký và danh sách cần chuẩn bị" />
        </details>
      </section>

      <Link
        to="/bank-link"
        className="block rounded-xl bg-blue-600 px-4 py-3 text-center font-semibold text-white hover:bg-blue-700"
      >
        Liên kết ngay
      </Link>
    </article>
  );
}
