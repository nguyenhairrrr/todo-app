# Báo cáo thực hành CI/CD với GitHub Actions và Vercel

**Nguyễn Hoàng Hải · MSSV 23520416**

[Kho mã nguồn GitHub](https://github.com/nguyenhairrrr/todo-app) · [Website Production](https://todo-app-sooty-alpha-67.vercel.app/) · [Bản Preview của PR #6](https://todo-app-git-feature-doi-tieu-de-adudu1.vercel.app/)

Ứng dụng **Sổ công việc của tôi** được xây dựng bằng React và Vite. Trong bài thực hành, tôi kiểm tra hai tình huống trên cùng một dự án. Khi một test sai, GitHub Actions phát hiện lỗi và quy tắc bảo vệ nhánh chặn việc gộp mã. Khi các kiểm tra đạt, tôi có thể xem trước thay đổi rồi gộp vào `main` để Vercel tự triển khai. Với lần đổi tiêu đề, tôi đo được **22,36 giây** từ lúc xác nhận merge đến khi nhìn thấy tiêu đề mới trên Production.

## 1. Chức năng và kiểm thử

Người dùng nhập **Tên công việc** rồi bấm **Thêm**. Ứng dụng bỏ khoảng trắng ở hai đầu, chấp nhận tên dài từ 1 đến 100 ký tự và báo lỗi nếu tên không hợp lệ. Mỗi việc có một ô đánh dấu hoàn thành và nút **Xóa**. Ba bộ lọc **Tất cả**, **Chưa xong** và **Đã xong** quyết định những việc hiển thị. Dòng **Còn N việc** đếm số việc chưa hoàn thành trong toàn bộ danh sách.

Tôi tách các hàm xử lý danh sách trong [todo.js](../src/lib/todo.js) khỏi phần đọc và ghi dữ liệu trong [storage.js](../src/lib/storage.js). Trình duyệt lưu danh sách cùng trạng thái hoàn thành ở khóa `todos` trong `localStorage`, nên khi tải lại cùng trang, người dùng vẫn thấy các việc đã lưu.

### Kết quả ban đầu

| Mức kiểm thử | Tệp | Số ca đạt ở phần 1 | Nội dung kiểm tra |
| --- | --- | ---: | --- |
| Unit | [todo.test.js](../src/lib/todo.test.js) | 10/10 | Độ dài 0, 1, 100, 101 ký tự, khoảng trắng, đổi trạng thái, xóa, lọc và đếm |
| Giao diện | [App.test.jsx](../src/App.test.jsx) | 4/4 | Thêm việc, từ chối hai kiểu dữ liệu sai và xóa việc |
| E2E | [todo.spec.js](../e2e/todo.spec.js) | 2/2 | Thêm, hoàn thành, lọc và kiểm tra dữ liệu sau khi tải lại |
| **Tổng** | | **16/16** | |

Lệnh `npm test` chạy 14 ca Vitest trong 3,29 giây. Trong đó, 10 ca kiểm tra logic và 4 ca kiểm tra giao diện.

![Vitest ghi nhận 14 test đạt trong hai tệp](images/01-vitest.webp)

Lệnh `npm run test:e2e` chạy 2 ca Playwright trên Chromium trong 3,2 giây. Ca thứ hai kiểm tra cả việc đã xong và chưa xong sau khi tải lại trang.

![Playwright ghi nhận cả hai kịch bản E2E đều đạt](images/02-e2e.webp)

Sau ba PR chức năng, mã nguồn tại [commit 3b8f758](https://github.com/nguyenhairrrr/todo-app/commit/3b8f7588bf54a43ec37e769f13a9cead8277a132) có **37 ca kiểm thử** gồm 18 unit, 15 giao diện và 4 E2E. Số này được đếm từ các tệp test, trong đó `test.each` của giao diện chạy với hai bộ dữ liệu. Hai ảnh trên ghi lại lần chạy ban đầu, trước khi bổ sung chức năng.

## 2. Tự động kiểm tra bằng GitHub Actions

Trong [ci.yml](../.github/workflows/ci.yml), khối `on` khai báo hai sự kiện là `pull_request` và `push` vào `main`. Hai job đều dùng Ubuntu, Node.js 24 và `npm ci` để cài đúng các phiên bản trong [package-lock.json](../package-lock.json).

1. **unit-and-build** chạy `npm test` rồi `npm run build` để kiểm tra logic, giao diện và khả năng tạo bản triển khai.
2. **e2e** khai báo `needs: unit-and-build`. Sau khi job đầu thành công, job này cài Chromium cùng các thư viện cần thiết rồi chạy `npm run test:e2e`. Cách sắp xếp này tránh khởi chạy trình duyệt khi bộ test trước đã phát hiện lỗi.

### Lần chạy thành công

Ở lần push cấu hình CI lên `main` tại commit `b1a2ae4`, job đầu hoàn thành trong 13 giây và job E2E hoàn thành trong 37 giây.

![Sơ đồ workflow cho thấy hai job lần lượt thành công](images/03-ci-xanh.webp)

### Thử nghiệm một test sai

Trên nhánh `thu-loi`, tôi mở [PR #1](https://github.com/nguyenhairrrr/todo-app/pull/1) sau khi cố tình thay đổi giá trị mong đợi trong test thêm một việc. GitHub Actions báo `unit-and-build` thất bại sau 11 giây và bỏ qua `e2e`.

![PR số 1 có một kiểm tra thất bại và một kiểm tra bị bỏ qua](images/04-pr-do.webp)

Log chỉ ra vị trí **src/App.test.jsx, dòng 18, cột 38**. Sau khi thêm “Mua sữa”, ứng dụng trả về **Còn 1 việc**. Test lại yêu cầu **Còn 2 việc**, nên phép kiểm tra `toHaveTextContent` thất bại. Kết quả trên giao diện đúng với thao tác đã thực hiện. Nguyên nhân nằm ở giá trị tôi cố tình sửa trong test.

![Log Vitest hiển thị giá trị mong đợi, giá trị nhận được và dòng 18](images/05-log.webp)

## 3. Bảo vệ nhánh main và gộp thay đổi qua pull request

### Cấu hình bảo vệ nhánh

Tôi bật quy tắc `protect-main` ở trạng thái **Active**, áp dụng cho `main` và để trống danh sách ngoại lệ. Mọi thay đổi phải đi qua PR. Vì đây là bài cá nhân, tôi đặt số lượt phê duyệt bắt buộc bằng **0**. Nhánh đề xuất phải cập nhật với `main` và đáp ứng hai kiểm tra bắt buộc từ GitHub Actions là `unit-and-build` và `e2e`.

![Quy tắc protect-main đang hoạt động và áp dụng cho main](images/06a-quy-tac.webp)

![Yêu cầu pull request với số lượt phê duyệt bắt buộc bằng 0](images/06b-peer-review.webp)

![Hai kiểm tra bắt buộc và tùy chọn cập nhật nhánh trước khi merge](images/06c-status-checks.webp)

### Thử đẩy trực tiếp vào main

Từ nhánh thử nghiệm có một commit rỗng, tôi chạy `git push origin HEAD:main`. GitHub từ chối cập nhật nhánh đích và trả về các dòng sau.

```text
remote: error: GH013: Repository rule violations found for refs/heads/main.
remote: - Changes must be made through a pull request.
remote: - 2 of 2 required status checks are expected.
! [remote rejected] HEAD -> main (push declined due to repository rule violations)
```

![Terminal hiển thị GH013 và lý do từ chối cập nhật main](images/07-push.png)

### Thử merge khi CI thất bại

Tôi lặp lại tình huống sai test trên nhánh `thu-loi-bao-ve` trong [PR #2](https://github.com/nguyenhairrrr/todo-app/pull/2). Job đầu thất bại sau 7 giây, job E2E bị bỏ qua. Cả hai đều mang nhãn **Required** và nút **Merge pull request** bị vô hiệu hóa.

![GitHub khóa nút merge do yêu cầu kiểm tra chưa được đáp ứng](images/08-khoa-merge.webp)

So sánh hai PR cho thấy vai trò của từng cấu hình. Ở PR #1, CI đã báo lỗi nhưng GitHub vẫn cho phép merge vì nhánh chưa được bảo vệ. Ở PR #2, cùng dạng lỗi đã chặn merge. Việc GitHub báo không có xung đột mã nguồn chỉ cho biết hai nhánh có thể gộp về mặt kỹ thuật.

### Ba PR chức năng đã merge

| Pull request | Nhánh | Test mới | Kết quả CI | Commit merge |
| --- | --- | --- | --- | --- |
| [#3 · Đếm ký tự](https://github.com/nguyenhairrrr/todo-app/pull/3) | `feature/dem-ky-tu` | 3 giao diện | 2/2 đạt | `c2ca624` |
| [#4 · Tìm kiếm](https://github.com/nguyenhairrrr/todo-app/pull/4) | `feature/tim-kiem` | 4 unit, 3 giao diện, 1 E2E | 2/2 đạt | `035ffb4` |
| [#5 · Hoàn tác xóa](https://github.com/nguyenhairrrr/todo-app/pull/5) | `feature/hoan-tac` | 4 unit, 5 giao diện, 1 E2E | 2/2 đạt | `161f25a` |

![Danh sách ba pull request chức năng đã merge trên GitHub](images/15-danh-sach-pr.webp)

<details>
<summary>PR #3 · Đếm ký tự khi nhập</summary>

Bộ đếm bỏ khoảng trắng ở hai đầu và tính ký tự tiếng Việt có dấu. Khi nhập “Hoàn thành bài tập CI/CD”, giao diện hiển thị **24/100**. Các test mới kiểm tra lúc nhập, khi vượt giới hạn và lúc bộ đếm trở về 0 sau khi thêm.

![Bộ đếm hiển thị 24 trên 100 ký tự](images/09-dem-ky-tu.webp)

![PR số 3 có hai kiểm tra bắt buộc đạt trong 10 giây và 31 giây](images/10-pr-dem-ky-tu.webp)

</details>

<details>
<summary>PR #4 · Tìm kiếm kết hợp với bộ lọc</summary>

Khi tìm “công”, danh sách hiển thị một kết quả phù hợp, còn bộ đếm vẫn ghi **Còn 3 việc** vì nó tính trên toàn bộ danh sách. Các test còn kiểm tra truy vấn không dấu, kết hợp trạng thái và xóa từ khóa.

![Danh sách thu hẹp theo từ khóa và bộ đếm tổng giữ nguyên](images/11-tim-kiem.webp)

![PR số 4 có hai kiểm tra bắt buộc đạt trong 9 giây và 36 giây](images/12-pr-tim-kiem.webp)

</details>

<details>
<summary>PR #5 · Hoàn tác lần xóa gần nhất</summary>

Người dùng có 8 giây để khôi phục công việc vừa xóa. Các test kiểm tra vị trí, trạng thái, thời hạn hoàn tác và trường hợp xóa liên tiếp. Kịch bản E2E kiểm tra dữ liệu sau khi hoàn tác rồi tải lại trang.

![Thông báo Đã xóa công việc kèm nút Hoàn tác](images/13-hoan-tac.webp)

![PR số 5 có hai kiểm tra bắt buộc đạt trong 10 giây và 34 giây](images/14-pr-hoan-tac.webp)

</details>

## 4. Triển khai và so sánh hai phiên bản trên Vercel

Tôi kết nối kho GitHub với Vercel, chọn Vite, thư mục gốc `./`, lệnh build `npm run build` và thư mục đầu ra `dist`. Lần triển khai đầu tiên từ `main` hoàn thành trong **9 giây**.

![Vercel thông báo đã triển khai Production lần đầu](images/16-vercel-deploy.webp)

### Trước khi merge

Trong [PR #6](https://github.com/nguyenhairrrr/todo-app/pull/6), tôi đổi tiêu đề trang và tiêu đề tab trình duyệt. Vercel tạo đường dẫn Preview để kiểm tra thay đổi. GitHub hiển thị cả bốn kiểm tra thành công, gồm hai job CI và hai kiểm tra của Vercel.

![Bình luận Vercel có liên kết Preview ở trạng thái Ready và bốn kiểm tra đạt](images/17-vercel-preview-pr.webp)

| Phiên bản | Nhánh | Tiêu đề trước khi merge |
| --- | --- | --- |
| [Production](https://todo-app-sooty-alpha-67.vercel.app/) | `main` | Việc cần làm |
| [Preview](https://todo-app-git-feature-doi-tieu-de-adudu1.vercel.app/) | `feature/doi-tieu-de` | Sổ công việc của tôi |

![Production bên trái giữ tiêu đề cũ, Preview bên phải có tiêu đề mới](images/18-so-sanh-preview-production.webp)

### Sau khi merge

Tôi bắt đầu bấm giờ khi chọn **Confirm merge** trên PR #6. Tôi tải lại địa chỉ Production và dừng đồng hồ khi thấy tiêu đề **Sổ công việc của tôi**. Thời gian đo được là **22,36 giây**.

![Địa chỉ Production hiển thị tiêu đề Sổ công việc của tôi sau khi merge](images/19-production-sau-merge.webp)

Phép đo này bao gồm thời gian chờ Vercel cập nhật và khoảng trễ đến lần tải lại trang mà tôi thấy thay đổi. Con số 9 giây ở lần tạo dự án chỉ mô tả lần triển khai đầu tiên. Sau khi PR #6 được gộp vào `main`, website đã cập nhật trên cùng địa chỉ Production mà không cần triển khai thủ công thêm lần nữa.
