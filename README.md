# Lịch Âm

Ứng dụng lịch Việt Nam cho Android và iOS, viết bằng Expo SDK 58, React Native và TypeScript.

- **Lịch tháng** hiển thị ngày dương và ngày âm, cho phép chuyển tháng, chọn ngày và quay về hôm nay.
- **Lịch ngày** mở bằng nút **Theo ngày**. Chạm vào tháng và năm ở cả hai chế độ rồi nhập trực tiếp hoặc chọn ngày, tháng và năm từ danh sách lọc theo chữ số. Khung ngày đã chọn có điểm sao, sự kiện và các nút **Chi tiết ngày** và **Thêm sự kiện**.
- **Sự kiện trong ngày** hiển thị một nhãn và đặt số lượng còn lại dưới nhãn trong mỗi ô lịch. Khung tháng rút gọn tên sự kiện trên một hàng. Chọn **Chi tiết ngày** để xem toàn bộ hoặc **Thêm sự kiện** để ghi sự kiện cá nhân. Nhãn xanh ngọc là dương lịch, nhãn vàng cam là âm lịch. Ghi chú được lưu trên thiết bị cho ngày đã chọn.
- **Đổi ngày** dùng cùng bộ nhập và chọn ngày có lọc như màn hình lịch, hỗ trợ cả hai chiều, kiểm tra ngày hợp lệ và tháng nhuận, rồi mở kết quả trong lịch tháng.
- **Cài đặt** có tiếng Việt và tiếng Anh, chế độ sáng/tối và màu nhấn. Màu áp dụng trực tiếp từ Color Picker được giữ riêng với danh sách tối đa bốn màu đặt tên. Khi xóa màu đã lưu đang dùng, ứng dụng trở về xanh dương mặc định. Ngôn ngữ và màu đã chọn được lưu trên thiết bị.
- Sau khi cài đặt, chức năng lịch và đổi ngày chạy offline.

## Chạy trên máy local

Cần Node.js 22.13+ (dòng 22 LTS) hoặc 24.3+ (dòng 24 LTS).

```sh
git clone https://github.com/nduyhung99/lunar-calendar-mobile.git
cd lunar-calendar-mobile
npm ci
npm start
```

- **Điện thoại thật** dùng Expo Go tương thích với SDK 58 và quét mã QR trên cùng mạng Wi-Fi.
- **Android Emulator** mở trình giả lập rồi bấm `a` trong Expo CLI.
- **iOS Simulator** trên macOS có Xcode, mở trình giả lập rồi bấm `i`.
- **Web** chạy `npm run web` hoặc bấm `w`.

Nếu đã clone repo, chạy `git pull origin main` trong thư mục dự án trước `npm ci`. Để build native cục bộ, dùng `npx expo run:android` hoặc `npx expo run:ios` với Android SDK hoặc Xcode tương ứng.

## Kiểm tra

```sh
npm test
npm run lint
npm run typecheck
npx expo export --platform all
```

## Cách tính lịch

Khoảng dương lịch hỗ trợ là 01/01/1900 đến 31/12/2099. Bộ chuyển đổi dùng quy ước lịch Việt Nam theo UTC+7, với phép tính sóc và kinh độ Mặt Trời theo phương pháp Meeus do Hồ Ngọc Đức trình bày. Quy ước UTC+7 áp dụng cho toàn bộ khoảng năm. Những ngày trong tương lai là kết quả tính toán, và các lịch dân sự lịch sử có thể dùng quy ước khác. Bộ kiểm thử đối chiếu một số mốc đã biết và kiểm tra chuyển đổi khứ hồi cho từng ngày trong khoảng hỗ trợ.

## Lịch ngày và quy tắc dân gian

Tiết khí tính gần đúng theo kinh độ biểu kiến của Mặt Trời, chia vòng hoàng đạo thành 24 cung, mỗi cung 15°. Ứng dụng hiển thị ý nghĩa tên gọi, kinh độ tại mốc bắt đầu và ngày giao tiết gần đúng theo UTC+7. [Hong Kong Observatory](https://www.hko.gov.hk/en/gts/time/24solarterms.htm)

Ngày và giờ hoàng đạo dùng bảng 12 thần theo tháng âm và địa chi. Tháng nhuận dùng số của tháng trước nó. Trực tính theo địa chi ngày và tháng tiết khí. Gợi ý nên làm và nên kiêng là ví dụ theo Trực. Mục ngày kỵ gồm Tam Nương và Nguyệt Kỵ. Mục Ngọc Hạp Thông Thư hiện khi khớp quy tắc Nguyệt Đức Hợp. [Nguồn lịch Việt và bảng 12 thần](https://licham.net/phuong-phap-tinh) · [Thập nhị trực](https://tao.inti.foundation/thap-nhi-truc-la-gi) · [Nguyệt Đức Hợp](https://phongthuytuongminh.com/vi/than-sat-nguyet-duc-hop-yue-de-he-monthly-virtue-combo.html)

Nhị thập bát tú luân phiên theo chu kỳ 28 ngày. Mốc đối chiếu là sao Bích ngày 12/07/2023. Ứng dụng dùng thang tham khảo 0–5 sao có nửa sao. Ngày Hoàng đạo cộng 2 điểm, Trực thuộc nhóm cát và cát tú mỗi yếu tố cộng 1,5 điểm. Trực Nguy cộng 1 điểm vì các lịch có cách xếp khác nhau. Điểm là cách tổng hợp của ứng dụng để đọc phong tục. [Viện Nghiên cứu Hán Nôm](https://hannom.vass.gov.vn/nghien-cuu-van-ban/so-luoc-ve-nhi-thap-bat-tu-trong-tai-lieu-lich-phap-han-nom-tap-chi-han-nom-so-1-80-2007-tr-32-39-506112) · [Bảng cát hung trong Nghi lễ](https://www.niemphat.vn/downloads/thuyet-phap/nghi-thuc/nghi-le-thieu-chuong-5-ht-hoan-thong.pdf#page=146) · [Lịch 2023](https://caitaohoancau.com/van-hoa/lich-toan-cau/lich-2023/) · [Thập nhị trực trong Hiệp kỷ](https://nhatnguyet.org/kien-thuc/bai-viet/muoi-hai-truc-kien-tru-man-binh-dinh-chap-pha-nguy-thanh-thu-khai-be-0f5b29)

## Tạo và chia sẻ bản cài

Tab **Thông tin** hiển thị phiên bản ứng dụng, số bản dựng nếu chạy từ bản native, và hai nút mở quy trình build trên GitHub. Chọn **Run workflow** trong GitHub Actions. Khi hoàn tất, mục **Summary** có trang bản dựng trên Expo và liên kết tải tệp đã ký.

| Nền tảng | Profile | Cách chia sẻ |
| --- | --- | --- |
| Android | `android-install` | Tải APK hoặc gửi liên kết bản dựng EAS. |
| iOS | `ios-install` | Gửi liên kết cài từ EAS cho thiết bị đã đăng ký UDID. |
| iOS | `ios-testflight` | Tạo IPA đã ký để tải lên App Store Connect. Chia sẻ lời mời TestFlight sau khi Apple cấp quyền phân phối. |

### Thiết lập build lần đầu

1. Đăng nhập Expo bằng `npx eas-cli@27.11.0 login`, sau đó chạy `npx eas-cli@27.11.0 init` để liên kết dự án. Commit cấu hình `app.json` có `extra.eas.projectId` lên nhánh muốn build.
2. Chạy bản dựng tương tác một lần cho từng profile bạn muốn dùng để thiết lập thông tin ký. Android dùng kho khóa ký từ EAS. iOS cần tài khoản Apple Developer và hồ sơ ký phù hợp. Đăng ký thiết bị thử iOS bằng `npx eas-cli@27.11.0 device:create` trước khi tạo bản cài nội bộ.

   ```sh
   npx eas-cli@27.11.0 build --platform android --profile android-install
   npx eas-cli@27.11.0 build --platform ios --profile ios-install
   npx eas-cli@27.11.0 build --platform ios --profile ios-testflight
   ```

3. Tạo [Expo access token](https://expo.dev/settings/access-tokens) và lưu trong **GitHub → Settings → Secrets and variables → Actions** với tên `EXPO_TOKEN`. Cần quyền ghi vào repo để chạy workflow.
4. Với TestFlight, gửi bản dựng bằng `npx eas-cli@27.11.0 submit --platform ios --id <build-id>` và quản lý lời mời trong App Store Connect. Mã bản dựng nằm ở cuối URL trang EAS.

Nếu muốn hiện **Mở bản cài** và **Sao chép liên kết** ngay trong app, khai báo URL HTTPS trong `EXPO_PUBLIC_ANDROID_INSTALL_URL` và `EXPO_PUBLIC_IOS_INSTALL_URL` trước khi build. Dùng URL tải APK hoặc trang EAS có quyền truy cập phù hợp cho Android và liên kết mời TestFlight hoặc trang EAS cho iOS. Với EAS cloud, cấu hình các biến công khai trong môi trường EAS mà profile sử dụng. Với bản chạy local, có thể sao chép `.env.example` thành `.env.local`. Các biến `EXPO_PUBLIC_*` được đóng gói với ứng dụng và chỉ dành cho liên kết có thể chia sẻ.

[Xây dựng APK](https://docs.expo.dev/build-reference/apk/) · [Phân phối nội bộ qua EAS](https://docs.expo.dev/build/internal-distribution/) · [Mời người dùng thử qua TestFlight](https://developer.apple.com/help/app-store-connect/test-a-beta-version/invite-external-testers/)

### Tải APK từ ứng dụng Android

Bật **Publish the signed APK for public in-app downloads** khi chạy workflow **Build Android installer**. Workflow sẽ đăng tệp APK lên [bản phát hành Android](https://github.com/nduyhung99/lunar-calendar-mobile/releases/tag/android-apk). Nút **Thông tin → Tải APK** dùng liên kết cố định của bản phát hành. Nếu bạn phân phối APK ở nơi khác, có thể đặt `EXPO_PUBLIC_ANDROID_INSTALL_URL` thành liên kết HTTPS trực tiếp đến tệp `.apk`.

Trong bản Android native, nút này đưa tệp vào hàng đợi tải của Android và lưu vào thư mục **Tải xuống**. Người dùng có thể mở thông báo tải xong hoặc vào ứng dụng quản lý tệp để chia sẻ APK. Cài đặt vẫn được xác nhận riêng trên Android. Expo Go và web tải qua trình duyệt. Cần build lại ứng dụng Android để tích hợp trình tải tệp và phần đo thanh điều hướng của hệ thống.

Trong **Cài đặt → Màu chữ trên lịch**, bạn có thể dùng màu tự động, trắng, đen hoặc chọn màu riêng. Cài đặt này áp dụng cho khung ngày và ô ngày đang chọn.

## Widget màn hình chính

Mở **Cài đặt → Widget màn hình chính** và chọn **Lịch ngày · Ngang 4×2** hoặc **Lịch ngày · Vuông 2×2** để chỉnh riêng màu chữ, cỡ chữ, màu nền, độ trong suốt, kích cỡ khung nền và bố cục chữ. Chiều ngang và chiều dọc của khung nền chỉnh riêng từ 60% đến 100%. Khi thu gọn bố cục chữ, nhãn Âm lịch, tháng và năm tách thành các dòng riêng. Cả hai widget dùng các tên này trong danh sách tiện ích Android và iOS. Trên iOS, mở ứng dụng một lần để nạp dữ liệu. Widget cần bản cài Android hoặc iOS có mã native của dự án.

Ngoài hai widget Lịch ngày, có thêm **Đồng hồ âm lịch · 4×2** với giờ Việt Nam, ngày dương, ngày âm và điểm tốt/xấu cùng số sao; **Hôm nay · Ngang 2×1** với số ngày dương, thứ và ngày âm trên một hàng; và **Hôm nay · Dọc 1×2** với thứ, ngày tháng dương và ngày âm trong một cột. Trên iOS, hai bố cục Hôm nay được đặt bên trong ô widget cỡ nhỏ của hệ thống. Mỗi widget lưu cấu hình và ảnh nền riêng.

**Sự kiện sắp tới · 4×2** mặc định hiển thị tối đa ba sự kiện gần nhất trong 12 tháng, kèm ngày diễn ra và số ngày còn lại theo giờ Việt Nam. Chọn **Tự chọn** trong mục cài đặt của widget để tìm theo tên, lọc sự kiện cá nhân hoặc ngày lễ và chọn tối đa ba ngày diễn ra trong 10 năm tới. Bộ lọc **Từ ngày – Đến ngày** cho phép chọn hai mốc dương lịch. Với sự kiện lặp, lựa chọn gắn với ngày đã chọn. Chạm một dòng trên widget để mở ngày đó.

Widget dùng ngày Việt Nam (UTC+7). Hệ điều hành quyết định thời điểm làm mới thực tế. Trên iOS, mỗi lần mở ứng dụng sẽ nạp lại lịch cập nhật cho 366 ngày. Nếu thay đổi thuật toán lịch âm hoặc quy tắc chấm điểm ngày, chạy `node --no-warnings scripts/generate-widget-days.mjs` để cập nhật dữ liệu dùng ngoại tuyến trên Android.

## Đếm ngược

Chạm biểu tượng đồng hồ cát trong màn **Lịch** để ghim một ngày âm hoặc dương, hoặc chọn một lần diễn ra từ danh sách sự kiện sắp tới. Số ngày tính theo giờ Việt Nam. Chạm mục đã ghim để mở ngày đó, hoặc dùng nút chỉnh sửa để đổi ngày hay bỏ ghim. Tệp sao lưu lưu cả mục đếm ngược.

Trong **Cài đặt → Ảnh nền khung ngày**, bạn có thể chọn riêng ảnh từ thiết bị cho **Theo tháng** và **Theo ngày**. Mỗi widget có ảnh nền riêng trong **Cài đặt → Widget màn hình chính**. Cấu hình chung và ảnh nền đã có được dùng làm mặc định cho cả hai khi cập nhật. Ảnh được lưu cục bộ. Mỗi mục có thể tắt ảnh mà vẫn giữ tệp đã chọn, hoặc dùng ảnh làm nền chính để giữ màu gốc.

## Sự kiện lặp và lời nhắc

Khi thêm hoặc sửa sự kiện cá nhân, chọn **Lặp lại** theo tháng hoặc năm âm/dương lịch. Lịch âm mặc định dùng tháng thường và chuyển ngày 30 sang ngày cuối tháng nếu tháng đó thiếu ngày 30. Có thể tính cả tháng nhuận, chỉ dùng tháng nhuận cho lịch lặp hằng năm, hoặc bỏ qua tháng thiếu ngày. Sửa hay xóa một lần lặp sẽ áp dụng cho cả chuỗi.

Bật **Nhắc sự kiện** để chọn giờ Việt Nam (UTC+7) và nhắc trong ngày hoặc trước 1, 3 hay 7 ngày. Biểu mẫu hiển thị lần diễn ra và thời điểm nhắc kế tiếp. Web cho phép lưu và xem trước. Thông báo cục bộ cần bản cài Android hoặc iOS và quyền thông báo. Ứng dụng đặt trước các lời nhắc gần nhất, tối đa 12 lần cho mỗi sự kiện và 60 lời nhắc chờ, rồi bổ sung khi mở lại ứng dụng. Android có thể giao lời nhắc trễ hơn giờ đã chọn tùy cách hệ thống quản lý pin.

Trong **Cài đặt → Nhắc ngày lễ**, chọn từng ngày lễ âm hoặc dương để bật hoặc tắt lời nhắc hằng năm. Có thể dùng cùng các mốc báo trước và giờ Việt Nam như lời nhắc cá nhân. Ngày lễ âm dùng tháng thường. Lịch nhắc đã chọn được lưu cùng tệp sao lưu.

Trong màn hình **Lịch**, mở **Sắp tới** để xem sự kiện **Sắp tới** hoặc **Đã qua**. Chọn 7 ngày, 30 ngày, từ 1 đến 12 tháng, từ 1 đến 10 năm hoặc chọn hai mốc dương lịch bằng bộ lọc **Từ ngày – Đến ngày**. Hôm nay nằm trong **Sắp tới**. **Đã qua** tính đến hôm qua và xếp ngày gần nhất lên trước. Có thể lọc **Tất cả**, **Cá nhân** hoặc **Ngày lễ**, và tìm theo tên trong khoảng đang chọn. Tìm kiếm tiếng Việt hỗ trợ gõ có dấu hoặc không dấu. Chạm vào kết quả để mở đúng ngày ở chế độ **Theo ngày**.

## Sao lưu và khôi phục

Vào **Cài đặt → Sao lưu và khôi phục** để xuất tệp JSON chứa sự kiện cá nhân, quy tắc lặp và nhắc, cài đặt giao diện, widget và ảnh nền. Khi nhập, xem trước số sự kiện sẽ thêm và số trùng trước khi xác nhận. Mặc định, sự kiện trùng ID giữ bản trên máy đích. Nếu chọn **Ưu tiên bản sửa gần nhất**, bản trong tệp chỉ thay bản trên máy khi có mốc sửa mới hơn hoặc khi bản trên máy chưa ghi nhận mốc sửa. Mốc bằng nhau hoặc thiếu mốc trong tệp sẽ giữ bản trên máy. Có thể xem giờ tạo và sửa lần cuối trong biểu mẫu sửa sự kiện. Cài đặt và ảnh nền lấy từ tệp sao lưu. Sau khi nhập, Android và iOS đồng bộ lời nhắc theo quyền thông báo của máy. Các widget được thêm vào màn hình chính qua menu hệ thống.
