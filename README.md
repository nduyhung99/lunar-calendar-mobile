# Lịch Âm

Ứng dụng lịch Việt Nam cho Android và iOS, viết bằng Expo SDK 58, React Native và TypeScript.

- **Lịch tháng** hiển thị ngày dương và ngày âm, cho phép chuyển tháng, chọn ngày và quay về hôm nay.
- **Sự kiện trong ngày** hiển thị tối đa hai nhãn trong ô lịch. Chạm vào ô để xem đủ các sự kiện hoặc ghi sự kiện cá nhân. Nhãn xanh ngọc là dương lịch, nhãn vàng cam là âm lịch. Ghi chú được lưu trên thiết bị cho ngày đã chọn.
- **Đổi ngày** hỗ trợ cả hai chiều, kiểm tra ngày hợp lệ và tháng nhuận, rồi mở kết quả trong lịch tháng.
- **Giao diện** mặc định dùng xanh dương. Có thể chọn sáng, tối hoặc theo hệ thống và đổi màu nhấn sang xanh ngọc, tím hoặc hồng. Ứng dụng lưu lựa chọn trên thiết bị.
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
