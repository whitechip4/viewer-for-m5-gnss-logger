#!/usr/bin/env tsx
/**
 * Set or update hashed password in .env file
 *
 * Usage: npm run set-user-password <password>
 * Example: npm run set-user-password "MySecurePassword123!"
 *
 * このスクリプトは以下の処理を実行します:
 * 1. コマンドライン引数からパスワードを受け取り
 * 2. パスワード強度バリデーション
 * 3. Argon2id でハッシュ化
 * 4. .env ファイルの HASHED_PASSWORD を更新（既存の場合は上書き）
 */

import { readFileSync, writeFileSync, existsSync } from 'fs';
import { hashPassword } from '../lib/auth';

/**
 * パスワード強度バリデーション
 */
function validatePasswordStrength(password: string): {
  isValid: boolean;
  errors: string[];
} {
  const errors: string[] = [];

  if (password.length < 12) {
    errors.push('パスワードは最低12文字である必要があります');
  }

  if (!/[A-Z]/.test(password)) {
    errors.push('パスワードには少なくとも1つの大文字を含める必要があります');
  }

  if (!/[a-z]/.test(password)) {
    errors.push('パスワードには少なくとも1つの小文字を含める必要があります');
  }

  if (!/\d/.test(password)) {
    errors.push('パスワードには少なくとも1つの数字を含める必要があります');
  }

  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
    errors.push('パスワードには少なくとも1つの記号を含める必要があります');
  }

  const commonPasswords = [
    'password', '123456', '12345678', 'qwerty', 'abc123',
    'monkey', 'master', 'dragon', '111111', 'baseball',
    'iloveyou', 'trustno1', 'sunshine', 'princess', 'admin',
    'welcome', 'shadow', 'ashley', 'football', 'jesus',
  ];
  const lowerPassword = password.toLowerCase();
  if (commonPasswords.some(common => lowerPassword.includes(common))) {
    errors.push('一般的なパスワードは使用できません');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

async function main() {
  const password = process.argv[2];

  // Check if password argument is provided
  if (!password) {
    console.error('❌ パスワードが指定されていません');
    console.error('\n使用方法:');
    console.error('  npm run set-user-password <password>');
    console.error('\n例:');
    console.error('  npm run set-user-password "MySecurePassword123!"\n');
    process.exit(1);
  }

  console.log('🔐 パスワードを設定します...\n');

  // Validate password strength
  console.log('📋 パスワード強度バリデーション中...');
  const validation = validatePasswordStrength(password);

  if (!validation.isValid) {
    console.error('\n❌ パスワード強度バリデーション失敗:');
    validation.errors.forEach(error => {
      console.error(`   - ${error}`);
    });
    console.error('\n💡 パスワード要件:');
    console.error('   - 最低12文字');
    console.error('   - 大文字と小文字を含む');
    console.error('   - 少なくとも1つの数字');
    console.error('   - 少なくとも1つの記号');
    console.error('   - 一般的なパスワードではない\n');
    process.exit(1);
  }
  console.log('✅ パスワード強度バリデーション完了\n');

  // Hash the password
  console.log('🔒 パスワードをハッシュ化中...');
  let hashedPassword: string;
  try {
    hashedPassword = await hashPassword(password);
    console.log('✅ ハッシュ化完了\n');
  } catch (error) {
    console.error('❌ ハッシュ化失敗:', error);
    process.exit(1);
  }

  // Update .env file
  console.log('📝 .env ファイルを更新中...');

  if (!existsSync('.env')) {
    console.error('❌ .env ファイルが見つかりません');
    console.error('\n💡 以下の手順で .env ファイルを作成してください:');
    console.error('   cp .env.example .env\n');
    process.exit(1);
  }

  try {
    let envContent = readFileSync('.env', 'utf-8');
    const lines = envContent.split('\n');

    // Update or add HASHED_PASSWORD
    const newLines: string[] = [];
    let hashPasswordFound = false;

    for (const line of lines) {
      if (line.startsWith('HASHED_PASSWORD=')) {
        // Replace existing HASHED_PASSWORD
        newLines.push(`HASHED_PASSWORD=${hashedPassword}`);
        hashPasswordFound = true;
      } else if (line.startsWith('PASSWORD=')) {
        // Skip PASSWORD line (we use HASHED_PASSWORD instead)
        continue;
      } else {
        newLines.push(line);
      }
    }

    // If HASHED_PASSWORD wasn't found, add it
    if (!hashPasswordFound) {
      // Find the last AUTH_USERNAME line and add HASHED_PASSWORD after it
      let inserted = false;
      for (let i = newLines.length - 1; i >= 0; i--) {
        if (newLines[i].startsWith('AUTH_USERNAME=')) {
          newLines.splice(i + 1, 0, `HASHED_PASSWORD=${hashedPassword}`);
          inserted = true;
          break;
        }
      }
      // If AUTH_USERNAME not found, add at the end
      if (!inserted) {
        newLines.push(`HASHED_PASSWORD=${hashedPassword}`);
      }
    }

    // Write updated content back to .env
    writeFileSync('.env', newLines.join('\n') + '\n');
    console.log('✅ .env ファイルを更新しました\n');

    console.log('========================================');
    console.log('✅ 完了!');
    console.log('========================================\n');
    console.log('ハッシュ化されたパスワード:');
    console.log('========================================');
    console.log(hashedPassword);
    console.log('========================================\n');

    console.log('💡 Vercel に環境変数を設定するには:');
    console.log('   Vercel ダッシュボード → Settings → Environment Variables');
    console.log(`   HASHED_PASSWORD=${hashedPassword}\n`);
  } catch (error) {
    console.error('❌ .env ファイルの更新に失敗しました:', error);
    process.exit(1);
  }
}

main().catch(error => {
  console.error('\n❌ エラーが発生しました:', error);
  process.exit(1);
});
