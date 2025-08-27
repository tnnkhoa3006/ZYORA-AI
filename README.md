# Zyora AI Server - Hệ thống AI với Ngữ cảnh

Server AI hỗ trợ tìm kiếm thông tin động thực vật với khả năng lưu trữ ngữ cảnh cuộc trò chuyện.

## Tính năng chính

- 🔍 **Tìm kiếm thông tin**: Tìm kiếm trên Wikipedia và tóm tắt bằng AI
- 💬 **Trò chuyện với AI**: Chat tự do với AI chuyên gia động thực vật
- 🧠 **Lưu ngữ cảnh**: Duy trì lịch sử cuộc trò chuyện theo session
- 🔄 **Mở rộng thông tin**: Hỏi thêm về chủ đề đã tìm kiếm
- 🧹 **Tự động dọn dẹp**: Xóa ngữ cảnh cũ sau 1 giờ không hoạt động

## Cài đặt

1. Cài đặt dependencies:
```bash
npm install
```

2. Tạo file `.env` và thêm API key:
```
GEMINI_API_KEY=your_gemini_api_key_here
PORT=5000
```

3. Chạy server:
```bash
npm start
```

## API Endpoints

### 1. Tìm kiếm thông tin - `GET /search`

Tìm kiếm thông tin về động thực vật trên Wikipedia.

**Parameters:**
- `keyword` (required): Từ khóa tìm kiếm
- `sessionId` (optional): ID session để lưu ngữ cảnh

**Response:**
```json
{
  "title": "Tên loài",
  "summary": "Tóm tắt thông tin",
  "image": "URL hình ảnh",
  "source": "URL Wikipedia",
  "sessionId": "session_id_generated"
}
```

**Example:**
```bash
GET /search?keyword=sư tử&sessionId=abc123
```

### 2. Mở rộng thông tin - `GET /expand`

Hỏi thêm hoặc mở rộng thông tin về chủ đề.

**Parameters:**
- `title` (required): Tiêu đề chủ đề
- `text` (required): Nội dung gốc
- `question` (optional): Câu hỏi cụ thể
- `sessionId` (optional): ID session

**Response:**
```json
{
  "answer": "Câu trả lời mở rộng",
  "sessionId": "session_id"
}
```

**Example:**
```bash
GET /expand?title=Sư tử&text=...&question=Thức ăn chính&sessionId=abc123
```

### 3. Trò chuyện với AI - `POST /chat`

Chat tự do với AI chuyên gia động thực vật.

**Body:**
```json
{
  "message": "Câu hỏi của bạn",
  "sessionId": "session_id_optional"
}
```

**Response:**
```json
{
  "answer": "Câu trả lời của AI",
  "sessionId": "session_id",
  "contextLength": 5
}
```

**Example:**
```bash
POST /chat
Content-Type: application/json

{
  "message": "Kể cho tôi nghe về loài mèo",
  "sessionId": "abc123"
}
```

### 4. Xem ngữ cảnh - `GET /context/:sessionId`

Xem lịch sử cuộc trò chuyện của session.

**Response:**
```json
{
  "sessionId": "abc123",
  "historyLength": 10,
  "lastInteraction": 1640995200000,
  "history": [
    {
      "role": "user",
      "content": "Tìm kiếm thông tin về: Sư tử",
      "timestamp": 1640995200000,
      "metadata": {}
    },
    {
      "role": "assistant", 
      "content": "Sư tử là loài mèo lớn...",
      "timestamp": 1640995201000,
      "metadata": {
        "title": "Sư tử",
        "type": "search"
      }
    }
  ]
}
```

### 5. Xóa ngữ cảnh - `DELETE /context/:sessionId`

Xóa toàn bộ ngữ cảnh của session.

**Response:**
```json
{
  "message": "Đã xóa ngữ cảnh thành công",
  "sessionId": "abc123"
}
```

## Cách sử dụng Session ID

1. **Tạo session mới**: Không cung cấp `sessionId`, server sẽ tạo mới
2. **Tiếp tục session**: Sử dụng `sessionId` từ response trước đó
3. **Lưu trữ**: Lưu `sessionId` ở client để duy trì cuộc trò chuyện
4. **Xóa session**: Gọi API delete khi muốn bắt đầu cuộc trò chuyện mới



## Lưu ý

- Ngữ cảnh được lưu trong memory, sẽ mất khi restart server
- Tự động xóa ngữ cảnh sau 1 giờ không hoạt động
- Giới hạn 20 tin nhắn trong lịch sử để tránh quá tải
- Cần có API key Gemini để sử dụng các tính năng AI
