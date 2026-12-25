/**
 * Nội dung Bức Thư Bí Mật.
 * Bạn có thể chỉnh sửa trực tiếp lời chúc, tên người nhận/người gửi tại đây.
 * (Link nhạc nền được đặt tại: src/config/mediaLinks.ts)
 */
export interface SecretLetterData {
  title: string;
  subtitle: string;
  greeting: string;
  paragraphs: string[];
  closingLabel: string;
  sender: string;
}

export const SECRET_LETTER: SecretLetterData = {
  title: 'Bức Thư Bí Mật',
  subtitle: 'Ẩn trong hộp quà đỏ dưới gốc cây thông Noel',
  greeting: 'Hello',
  paragraphs: [
    'Xin gửi đến cô nương hổ hấp 🤣🤣 ,',
    'Chúc em có một lễ giáng sinh an lành,',
    'Luôn hạnh phúc, vui vẻ,',
    'Luôn giữ mã nụ cười rạng rỡ như hoa hướng dương dưới nắng ấm',
    '',
    'Ờm…',
    'Chắc chả còn gì đâu',
    'Nhỉ 🤣🤣',
  ],
  closingLabel: 'Thân mến,',
  sender: 'Chef',
};
