const http = require('http');
const url = require('url');
const readline = require('readline');
const { google } = require('googleapis');

const PORT = 3456;
const REDIRECT_URI = `http://localhost:${PORT}/oauth2callback`;
const SCOPES = ['https://www.googleapis.com/auth/gmail.send'];

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function question(q) {
  return new Promise((resolve) => rl.question(q, resolve));
}

async function run() {
  console.log('====================================================');
  console.log('       GMAIL OAUTH2 REFRESH TOKEN HELPER           ');
  console.log('====================================================\n');
  console.log(`LƯU Ý: Trong Google Cloud Console -> Credentials -> OAuth 2.0 Client IDs:`);
  console.log(`Hãy thêm URL sau vào mục "Authorized redirect URIs":`);
  console.log(`👉  ${REDIRECT_URI}\n`);

  const clientId = (await question('Nhập Google Client ID: ')).trim();
  const clientSecret = (await question('Nhập Google Client Secret: ')).trim();
  const email = (await question('Nhập Gmail của bạn (vd: abc@gmail.com): ')).trim();

  rl.close();

  if (!clientId || !clientSecret) {
    console.error('❌ Thiếu Client ID hoặc Client Secret!');
    process.exit(1);
  }

  const oauth2Client = new google.auth.OAuth2(
    clientId,
    clientSecret,
    REDIRECT_URI,
  );

  const authUrl = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    prompt: 'consent', // Bắt buộc để luôn trả về refresh_token
    scope: SCOPES,
  });

  console.log('\n----------------------------------------------------');
  console.log('👉 BƯỚC TIẾP THEO: Mở đường link sau trên trình duyệt:');
  console.log('----------------------------------------------------');
  console.log(authUrl);
  console.log('----------------------------------------------------\n');
  console.log(`⏳ Đang đợi bạn đăng nhập và cấp quyền trên trình duyệt...\n`);

  const server = http.createServer(async (req, res) => {
    try {
      if (req.url && req.url.startsWith('/oauth2callback')) {
        const query = url.parse(req.url, true).query;
        const code = query.code;

        if (!code) {
          res.writeHead(400, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end('<h3>❌ Không tìm thấy authorization code.</h3>');
          return;
        }

        const { tokens } = await oauth2Client.getToken(code);

        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(`
          <div style="font-family: sans-serif; text-align: center; padding: 40px;">
            <h2 style="color: #10b981;">✅ Lấy Refresh Token thành công!</h2>
            <p>Bạn có thể đóng tab trình duyệt này và quay lại terminal.</p>
          </div>
        `);

        console.log('====================================================');
        console.log('🎉 THÀNH CÔNG! CÁC BIẾN MÔI TRƯỜNG CHO BẠN:');
        console.log('====================================================\n');
        console.log(`GMAIL_CLIENT_ID=${clientId}`);
        console.log(`GMAIL_CLIENT_SECRET=${clientSecret}`);
        console.log(`GMAIL_REFRESH_TOKEN=${tokens.refresh_token}`);
        console.log(`GMAIL_USER=${email}\n`);
        console.log('====================================================');
        console.log('👉 Hãy copy các dòng trên dán vào file .env và Render Dashboard!');
        console.log('====================================================\n');

        server.close();
        process.exit(0);
      }
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(`<h3>❌ Lỗi khi lấy token: ${err.message}</h3>`);
      console.error('❌ Lỗi:', err);
      server.close();
      process.exit(1);
    }
  });

  server.listen(PORT);
}

run();
