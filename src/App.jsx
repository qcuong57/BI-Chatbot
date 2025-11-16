// src/App.jsx
import React, { useState, useEffect, useRef } from "react";
import { initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  onAuthStateChanged,
  signOut,
} from "firebase/auth";

import SupersetEmbed from "./components/SupersetEmbed";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

const API_ENDPOINT = "http://localhost:6001/ask";

function App() {
  const [user, setUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(scrollToBottom, [messages]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        setMessages([
          {
            sender: "bot",
            text: `Chào ${currentUser.displayName}, bạn muốn hỏi gì về dữ liệu?`,
            embedData: null,
            embedHasLoaded: false, // Thêm state mặc định
          },
        ]);
      }
    });
    return () => unsubscribe();
  }, []);

  const signInWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error("Lỗi đăng nhập:", error);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setUser(null);
    setMessages([]);
  };

  // ⭐ HÀM MỚI: Xử lý khi embed đã tải xong
  const handleEmbedLoaded = (messageIndex) => {
    setMessages(prevMessages => 
      prevMessages.map((msg, idx) => {
        // Tìm đúng tin nhắn và đánh dấu là đã tải xong
        if (idx === messageIndex) {
          return { ...msg, embedHasLoaded: true };
        }
        return msg;
      })
    );
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage = {
      sender: "user",
      text: input,
      embedData: null,
      embedHasLoaded: false,
    };
    setMessages((prev) => [...prev, userMessage]);
    const currentQuestion = input;
    setInput("");
    setIsLoading(true);

    try {
      const idToken = await user.getIdToken(true);

      const response = await fetch(API_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          question: currentQuestion,
        }),
      });

      const data = await response.json();
      console.log("📦 Response từ backend:", data);

      let botText = "";
      let embedData = null;
      let embedHasLoaded = false; // ⭐ Mặc định là false

      if (data.success) {
        if (data.data && data.data.answer) {
          botText = data.data.answer;

          if (
            (data.data.type === "embedded_dashboard" || 
             data.data.type === "embedded_chart") && 
            data.data.embed
          ) {
            embedData = data.data.embed;
            // 'embedHasLoaded' vẫn là false, chờ callback
          } 
          else if (data.data.dashboard && data.data.dashboard.url) {
            botText += `\n\n🔗 Bạn có thể xem trực tiếp tại: ${data.data.dashboard.url}`;
          }

          if (data.data.resultCount !== undefined) {
            console.log(`✅ Truy vấn trả về ${data.data.resultCount} kết quả`);
          }
        } else {
          botText = "Không nhận được câu trả lời từ hệ thống.";
        }
      } else {
        botText = `❌ Lỗi: ${data.error || data.message || "Không xác định"}`;
      }

      setMessages((prev) => [
        ...prev,
        { 
          sender: "bot", 
          text: botText, 
          embedData: embedData, 
          embedHasLoaded: embedHasLoaded // ⭐ Thêm state vào tin nhắn mới
        },
      ]);
    } catch (error) {
      console.error("❌ Lỗi gọi API:", error);
      setMessages((prev) => [
        ...prev,
        {
          sender: "bot",
          text: `⚠️ Lỗi kết nối: ${error.message}`,
          embedData: null,
          embedHasLoaded: false,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  // Giao diện đăng nhập
  if (!user) {
    return (
      <div className="App-login">
        <h1>Chatbot BI</h1>
        <p>Đăng nhập để bắt đầu phân tích dữ liệu</p>
        <button onClick={signInWithGoogle}>Đăng nhập bằng Google</button>
      </div>
    );
  }

  // Giao diện chat
  return (
    <div className="App">
      <header className="App-header">
        <span>Chatbot BI (Xin chào, {user.displayName})</span>
        <button onClick={handleSignOut} className="logout-btn">
          Đăng xuất
        </button>
      </header>

      <div className="chat-window">
        {messages.map((msg, index) => (
          <div key={index} className={`message ${msg.sender}`}>
            <div className="message-content">
              
              {/* ⭐ SỬA LOGIC RENDER TEXT:
                  Chỉ hiển thị text nếu: 
                  1. Đó là tin nhắn text (không có embed)
                  2. Đó là tin nhắn embed NHƯNG CHƯA TẢI XONG
              */}
              {(!msg.embedData || (msg.embedData && !msg.embedHasLoaded)) && (
                <div style={{ whiteSpace: "pre-wrap" }}>
                  {msg.text.split("\n").map((line, i) => (
                    <React.Fragment key={i}>
                      {line}
                      {i < msg.text.split("\n").length - 1 && <br />}
                    </React.Fragment>
                  ))}
                </div>
              )}

              {/* ⭐ TRUYỀN PROP onEmbedLoad VÀO COMPONENT */}
              {msg.embedData && (
                <SupersetEmbed 
                  embedData={msg.embedData} 
                  onEmbedLoad={() => handleEmbedLoaded(index)}
                />
              )}
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="message bot loading">
            <span></span>
            <span></span>
            <span></span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <form className="chat-input-form" onSubmit={handleSend}>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={isLoading}
          placeholder="Hỏi về doanh thu, sản phẩm, khách hàng..."
        />
        <button type="submit" disabled={isLoading}>
          {isLoading ? "⏳" : "Gửi"}
        </button>
      </form>
    </div>
  );
}

export default App;