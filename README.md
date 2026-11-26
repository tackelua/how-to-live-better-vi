# Sống Đáng Giá — HowToLiveBetter Tiếng Việt

Website đọc trực tuyến hiện đại, miễn phí 100%, không quảng cáo cho cẩm nang sống thực chứng **«高性价比人生指南» (*HowToLiveBetter*)** phiên bản tiếng Việt:

🌐 **Đọc trực tuyến:** **https://life.githsoft.com**

## Nguồn dữ liệu & Giấy phép (CC BY 4.0)

- **Nguyên tác:** [`eternity4719/HowToLiveBetter`](https://github.com/eternity4719/HowToLiveBetter) (CC BY 4.0)
- **36 chương Việt hóa, Pháp luật VN & Tự kiểm tra:** [`quangpao/HowToLiveBetter`](https://github.com/quangpao/HowToLiveBetter) (CC BY 4.0)
- **9 bài chuyên đề dài:** [`luonglb/song-dang-tien`](https://github.com/luonglb/song-dang-tien) (CC BY 4.0)

Toàn bộ phần nội dung phát hành theo giấy phép [Creative Commons Attribution 4.0 International (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/). Mã nguồn giao diện web phát hành theo giấy phép [MIT](LICENSE-CODE). Hạ tầng và hỗ trợ kỹ thuật bởi [GithSoft.com](https://githsoft.com).

## Tính năng nổi bật (`v1.1.1`)

- **6 Trụ cột cuộc sống · 36 Chương · 785 Lời khuyên**: Có nhãn chi phí (Tiền, Thời gian, Ý chí), mức bằng chứng (A / B / C) và nút đánh dấu **Đã làm / Lưu sau**.
- **Không gian đọc & Mobile-First**: 3 chế độ ánh sáng (*Giấy sáng / Giấy ấm Sepia / Đêm sâu*), cỡ chữ (`A- / A / A+`), thanh nổi vùng ngón cái dưới đáy màn hình đọc di động (Bottom Sheet Mục lục & chuyển nhanh 36 chương), Scrollspy tự động.
- **10 Bài chuyên đề dài kèm Checklist thực hành**: Chế độ đánh dấu từng bước theo trình tự thời gian + khung đối chiếu **Pháp luật Việt Nam** nổi bật.
- **Tìm kiếm tiếng Việt không dấu & đa bộ lọc (`Cmd/Ctrl + K`)**: Lọc nhanh theo *Hạng A*, *0 đồng*, *Có Pháp luật VN*.
- **Sổ tay cá nhân (`/da-luu`)**: Quản lý mục lưu đọc sau, tiến độ 6 trụ cột, tiếp tục đọc dở (`Đọc tiếp`), xuất/nhập JSON & Markdown cục bộ (`localStorage`).
- **Tự kiểm tra 3 phút (`/tu-kiem-tra`)**: Sàng lọc 62 việc theo độ tuổi, giới tính & gia đình để xếp hạng ưu tiên.
- **Quiz hiểu lầm VN (`/hieu-lam`) & Công cụ Luật VN 2025–2026 (`/cong-cu`)**: 10 câu hiểu lầm phổ biến + máy tính Trợ cấp thôi việc/BHTN & Thuế TNCN 2026 (`15,5 triệu / 6,2 triệu`, biểu 5 bậc).
- **Tạo ảnh thẻ chia sẻ PNG (`1080×1350`)**: Xuất ảnh quote chuẩn Facebook / Threads / Zalo cho từng lời khuyên và kết quả Quiz.

## Phát triển tại local

```bash
npm install
npm run sync      # Kéo và chuẩn hóa dữ liệu từ quangpao & luonglb
npm run dev       # Chạy dev server
npm run build     # Build static site vào dist/
```
