// src/components/SupersetEmbed.jsx
import React, { useState, useEffect } from "react";

/**
 * Hiển thị dashboard hoặc chart Superset bằng iframe
 * Sử dụng Guest Token để nhúng an toàn
 */
const SupersetEmbed = ({ embedData, onEmbedLoad }) => {
  const {
    id,
    supersetUrl,
    guestToken, // Token này rất quan trọng
    type,
    chartId,
    chartName,
    dashboardName,
  } = embedData;
  const [isLoading, setIsLoading] = useState(true);
  const [iframeKey, setIframeKey] = useState(Date.now());

  useEffect(() => {
    setIsLoading(true);
    setIframeKey(Date.now());
  }, [embedData]);

  if (!supersetUrl) {
    return (
      <div style={styles.errorBox}>
        ⚠️ Thiếu Superset URL – không thể hiển thị.
      </div>
    );
  }

  // ⭐ SỬA LỖI: Kiểm tra guestToken ở đây là chính xác
  if (!guestToken) {
    return (
      <div style={styles.errorBox}>
        ⚠️ Lỗi: Không nhận được Guest Token từ máy chủ. Không thể nhúng.
      </div>
    );
  }

  let iframeUrl = "";
  let embedHeight = "700px";

  // ⭐ SỬA LỖI: Thêm `&guest_token=${guestToken}` vào URL
  // Chúng ta dùng '&' vì URL đã có tham số '?' (là standalone=3)
  if (chartId) {
    iframeUrl = `${supersetUrl}/superset/slice/${chartId}/?standalone=3&guest_token=${guestToken}`;
    embedHeight = "400px";
  } else {
    // Tương tự, thêm token cho dashboard
    iframeUrl = `${supersetUrl}/superset/dashboard/${id}/?standalone=2&guest_token=${guestToken}`;
    embedHeight = "600px";
  }

  const handleIframeLoad = () => {
    setIsLoading(false);
    if (onEmbedLoad) {
      onEmbedLoad();
    }
  };

  return (
    <div style={styles.container}>
      {isLoading && (
        <div style={styles.loadingOverlay}>
          <div style={styles.spinner}></div>
          <p>Đang tải...</p>
        </div>
      )}

      <iframe
        key={iframeKey}
        src={iframeUrl} // URL bây giờ đã chứa token
        title={`Superset Embed ${id}`}
        width="100%"
        height={embedHeight}
        frameBorder="0"
        allow="fullscreen"
        style={{ ...styles.iframe, height: embedHeight }}
        onLoad={handleIframeLoad}
        sandbox="allow-same-origin allow-scripts allow-forms allow-popups"
      />

      <div style={styles.footer}>
        {chartId ? (
          <>
            🎨 Biểu đồ: <b>{chartName || `Chart ${chartId}`}</b> từ dashboard{" "}
            <b>{dashboardName}</b>
          </>
        ) : (
          <>
            📊 Dashboard: <b>{dashboardName || `ID: ${id}`}</b>
          </>
        )}{" "}
        (đang hiển thị trong chatbot)
      </div>
    </div>
  );
};

// Styles
const styles = {
  container: {
    position: "relative",
    width: "100%",
    minHeight: "400px",
    border: "1px solid #ddd",
    borderRadius: "10px",
    overflow: "hidden",
    marginTop: "10px",
    boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
    backgroundColor: "#fff",
  },
  loadingOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(255,255,255,0.95)",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
  },
  spinner: {
    width: "40px",
    height: "40px",
    border: "4px solid #f3f3f3",
    borderTop: "4px solid #1890ff",
    borderRadius: "50%",
    animation: "spin 1s linear infinite",
  },
  iframe: {
    border: "none",
    width: "100%",
    display: "block",
  },
  footer: {
    padding: "8px 12px",
    background: "#fafafa",
    fontSize: "13px",
    textAlign: "center",
    color: "#555",
    borderTop: "1px solid #eee",
  },
  errorBox: {
    padding: "20px",
    color: "#b30000",
    background: "#fff4f4",
    border: "1px solid #ffcccc",
    borderRadius: "8px",
    marginTop: "10px",
  },
};

// Đảm bảo bạn đã thêm keyframes này vào file CSS chung (ví dụ App.css)
// @keyframes spin {
//   0% { transform: rotate(0deg); }
//   100% { transform: rotate(360deg); }
// }

export default SupersetEmbed;