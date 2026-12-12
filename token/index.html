
<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>TzuyHub | Get Key</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: 20px;
      background: #080b14;
      color: #f5f7ff;
      font-family: Arial, sans-serif;
    }
    .panel {
      width: 100%;
      max-width: 460px;
      padding: 28px;
      border: 1px solid #26334d;
      border-radius: 18px;
      background: #111827;
      text-align: center;
    }
    h2 { margin: 0 0 10px; }
    .sub { color: #9ca8bd; font-size: 14px; }
    #key {
      width: 100%;
      margin: 22px 0 14px;
      padding: 15px 10px;
      border: 1px solid #34445f;
      border-radius: 10px;
      background: #080d18;
      color: #7df9c2;
      text-align: center;
      font-size: 15px;
      font-weight: bold;
      overflow-wrap: anywhere;
    }
    button {
      width: 100%;
      padding: 14px;
      border: 0;
      border-radius: 10px;
      background: #19c987;
      color: #06140e;
      font-size: 16px;
      font-weight: bold;
      cursor: pointer;
    }
    button:disabled { opacity: .45; cursor: not-allowed; }
    #status { min-height: 20px; margin-top: 14px; font-size: 13px; }
    .error { color: #ff8585; }
    .success { color: #7df9c2; }
  </style>
</head>
<body>
  <main class="panel">
    <h2>TzuyHub GetKey</h2>
    <p class="sub">KEY của bạn đã sẵn sàng</p>

    <div id="key">Đang kiểm tra KEY...</div>

    <button id="copy" disabled>Sao chép KEY</button>
    <div id="status"></div>
  </main>

  <script>
    const keyBox = document.getElementById("key");
    const copyBtn = document.getElementById("copy");
    const statusBox = document.getElementById("status");

    const key = new URLSearchParams(location.search).get("key");

    // Tối thiểu 8 nhóm, mỗi nhóm 4 ký tự.
    const validKey = /^TZUY(?:-[A-Z0-9]{4}){8,}$/;

    if (!key || !validKey.test(key)) {
      keyBox.textContent = "KEY không hợp lệ hoặc bị thiếu.";
      statusBox.textContent = "Vui lòng kiểm tra lại đường dẫn.";
      statusBox.className = "error";
    } else {
      keyBox.textContent = key;
      copyBtn.disabled = false;

      copyBtn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(key);
          copyBtn.textContent = "Đã sao chép KEY";
          statusBox.textContent = "Sao chép thành công!";
          statusBox.className = "success";
        } catch {
          // Dự phòng cho trình duyệt không hỗ trợ Clipboard API.
          const input = document.createElement("textarea");
          input.value = key;
          document.body.appendChild(input);
          input.select();

          const copied = document.execCommand("copy");
          input.remove();

          statusBox.textContent = copied
            ? "Sao chép thành công!"
            : "Không thể tự sao chép. Hãy chọn và sao chép KEY.";
          statusBox.className = copied ? "success" : "error";
        }
      });
    }
  </script>
</body>
</html>
