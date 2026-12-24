/**
 * Nội dung Bức Thư Bí Mật.
 * Bạn có thể chỉnh sửa trực tiếp lời chúc, tên người nhận/người gửi tại đây.
 * (Link nhạc nền và link mở ở tab khác cuối thư được đặt chung tại: src/config/mediaLinks.ts)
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
    'Xin gửi đến cô nương hổ hấp 🤣🤣',
    'Chúc em có một lễ giáng sinh an lành,hạnh phúc,tràn ngập niềm vui',
    'Luôn hạnh phúc, luôn nở nụ cười như ánh nắng dịu nhẹ',
    'Ờm…',
    'Còn gì không nhể?? Tự nhiên quên mất ròi',
    'À',
    'Lướt xuống dưới đi',
    'Có bất ngờ á',
    'hì hì 😁 😁 😁',
  ],
  closingLabel: 'Thân mến,',
  sender: 'Chef',
};
