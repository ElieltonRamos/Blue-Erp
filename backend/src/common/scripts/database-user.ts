import * as mariadb from 'mariadb';
import * as bcrypt from 'bcryptjs';
import { ask, askValid, askPassword } from './database-seed';

interface UserRow {
  id: number;
  username: string;
  role: string;
  active: number | boolean;
}

async function chooseUser(conn: mariadb.Connection): Promise<UserRow | null> {
  const users = await conn.query<UserRow[]>('SELECT id, username, role, active FROM users ORDER BY username');

  if (users.length === 0) {
    console.log('   ❌ Nenhum usuário cadastrado.\n');
    return null;
  }

  console.log('\n   Usuários:');
  users.forEach((u, i) => {
    const status = u.active ? '' : ' (inativo)';
    console.log(`      ${i + 1} - ${u.username} [${u.role}]${status}`);
  });
  console.log('      0 - Cancelar');

  const answer = await askValid('   Escolha: ', (v) => {
    const n = Number(v);
    return Number.isInteger(n) && n >= 0 && n <= users.length ? null : 'Opção inválida.';
  });

  return Number(answer) === 0 ? null : users[Number(answer) - 1];
}

async function createUser(conn: mariadb.Connection): Promise<void> {
  const username = await askValid('   Usuário: ', (v) => (v ? null : 'Usuário obrigatório.'));

  const existing = await conn.query('SELECT id FROM users WHERE username = ?', [username]);
  if (existing.length > 0) {
    console.log('   ❌ Já existe um usuário com esse nome.\n');
    return;
  }

  const role = await askValid('   Role: ', (v) => (v ? null : 'Role obrigatória.'));
  const password = await askPassword();
  const hash = await bcrypt.hash(password, 10);

  await conn.query(
    `INSERT INTO users (username, password, role, workplace, active, created_at, updated_at)
     VALUES (?, ?, ?, '', true, NOW(), NOW())`,
    [username, hash, role],
  );

  console.log(`   ✅ Usuário '${username}' criado.\n`);
}

async function changePassword(conn: mariadb.Connection): Promise<void> {
  const user = await chooseUser(conn);
  if (!user) return;

  const password = await askPassword();
  const hash = await bcrypt.hash(password, 10);

  await conn.query('UPDATE users SET password = ?, updated_at = NOW() WHERE id = ?', [hash, user.id]);

  console.log(`   ✅ Senha de '${user.username}' alterada.\n`);
}

export async function runUserMenu(config: mariadb.ConnectionConfig): Promise<void> {
  while (true) {
    console.log('\n👤 Usuários\n');
    console.log('   1 - Criar usuário');
    console.log('   2 - Alterar senha');
    console.log('   3 - Voltar\n');

    const choice = await ask('Escolha uma opção: ');
    if (choice === '3') return;

    if (choice !== '1' && choice !== '2') {
      console.log('\n❌ Opção inválida!\n');
      continue;
    }

    const conn = await mariadb.createConnection(config);
    try {
      if (choice === '1') await createUser(conn);
      else await changePassword(conn);
    } catch (err) {
      console.log(`   ❌ Erro: ${err instanceof Error ? err.message : err}\n`);
    } finally {
      await conn.end();
    }
  }
}
