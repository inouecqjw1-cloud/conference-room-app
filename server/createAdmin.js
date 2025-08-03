// このスクリプトは、テスト用の管理者ユーザーを作成するための一度限りのものです。
// 実行後、生成されたSQLをDBeaverで実行してください。

const bcrypt = require('bcrypt');

const plainPassword = 'password'; // テスト用のパスワード
const saltRounds = 10; // ハッシュ化の強度

bcrypt.genSalt(saltRounds, function(err, salt) {
    bcrypt.hash(plainPassword, salt, function(err, hash) {
        if (err) {
            console.error('ハッシュ化エラー:', err);
            return;
        }
        console.log('以下のSQLをDBeaverで実行してください:');
        console.log('------------------------------------');
        console.log(
`INSERT INTO admins (name, email, password_hash, password_salt) VALUES ('テスト管理者', 'admin@example.com', '${hash}', '${salt}');`
        );
        console.log('------------------------------------');
    });
});
