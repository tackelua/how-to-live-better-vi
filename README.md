# Sống Đáng Giá — HowToLiveBetter Tiếng Việt

Website đọc trực tuyến hiện đại cho cẩm nang sống thực chứng **«高性价比人生指南» (*HowToLiveBetter*)** phiên bản tiếng Việt.

## Nguồn dữ liệu & Giấy phép (CC BY 4.0)

- **Nguyên tác:** [`eternity4719/HowToLiveBetter`](https://github.com/eternity4719/HowToLiveBetter) (CC BY 4.0)
- **36 chương Việt hóa, Pháp luật VN & Tự kiểm tra:** [`quangpao/HowToLiveBetter`](https://github.com/quangpao/HowToLiveBetter) (CC BY 4.0)
- **9 bài chuyên đề dài:** [`luonglb/song-dang-tien`](https://github.com/luonglb/song-dang-tien) (CC BY 4.0)

Toàn bộ phần nội dung phát hành theo giấy phép [Creative Commons Attribution 4.0 International (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/). Mã nguồn giao diện web phát hành theo giấy phép [MIT](LICENSE-CODE).

## Tính năng chính

- **6 Trụ cột cuộc sống · 36 Chương · 785 Lời khuyên**: Có nhãn chi phí (Tiền, Thời gian, Ý chí) và mức bằng chứng (A / B / C).
- **10 Bài chuyên đề dài**: Trình bày longform kèm khối đối chiếu pháp luật & bối cảnh Việt Nam.
- **Không gian đọc tập trung**: 3 chế độ ánh sáng (*Giấy sáng / Giấy ấm Sepia / Đêm sâu*), chỉnh cỡ chữ (`A- / A / A+`), bộ lọc nhanh trong chương (*Hạng A / 0 đồng / Ít ý chí / Chưa áp dụng*), lưu tiến độ đọc cục bộ (`localStorage`).
- **Tự kiểm tra 3 phút**: Đánh dấu nhanh theo độ tuổi & hoàn cảnh để lọc ra các việc chi phí thấp — lợi ích cao cần làm trước.
- **Tìm kiếm không dấu tức thì (`Cmd/Ctrl + K`)**: Chạy hoàn toàn tĩnh phía client.

## Phát triển tại local

```bash
npm install
npm run sync      # Kéo và chuẩn hóa dữ liệu từ quangpao & luonglb
npm run dev       # Chạy dev server
npm run build     # Build static site vào dist/
```
