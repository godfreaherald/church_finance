import { ActionForm } from '@/components/ActionForm';
import { requireAdmin } from '@/lib/auth';
import { rows } from '@/lib/db';
import { createUser, resetPassword, setUserActive } from './actions';

export default async function Users() {
  const me = await requireAdmin();
  const users = await rows<{ id: number; name: string; email: string; role: string; is_active: number }>(
    'SELECT id, name, email, role, is_active FROM users ORDER BY name',
  );
  return (
    <>
      <h1>Users</h1>
      <section className="card">
        <h2>Add a user</h2>
        <ActionForm action={createUser} submit="Create user" className="grid">
          <label>Name<input name="name" required /></label>
          <label>Email<input type="email" name="email" required /></label>
          <label>
            Role
            <select name="role" defaultValue="finance_officer">
              <option value="finance_officer">Finance officer (enters data)</option>
              <option value="admin">Admin (settings and reports)</option>
            </select>
          </label>
          <label>Temporary password<input type="password" name="password" autoComplete="new-password" minLength={10} required /></label>
        </ActionForm>
        <p className="muted">At least 10 characters with a letter and a number.</p>
      </section>
      <section className="card">
        <div className="scroll">
          <table className="stackable">
            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td data-label="Name">{u.name}</td><td data-label="Email">{u.email}</td>
                  <td data-label="Role">{u.role === 'admin' ? 'Admin' : 'Finance officer'}</td>
                  <td data-label="Status">{u.is_active ? 'Active' : 'Inactive'}</td>
                  <td>
                    {u.id !== me.id && (
                      <ActionForm action={setUserActive} submit={u.is_active ? 'Deactivate' : 'Activate'} className="inline">
                        <input type="hidden" name="id" value={u.id} />
                        <input type="hidden" name="active" value={u.is_active ? '0' : '1'} />
                      </ActionForm>
                    )}
                    <details>
                      <summary>Reset password</summary>
                      <ActionForm action={resetPassword} submit="Set password" className="stack">
                        <input type="hidden" name="id" value={u.id} />
                        <input type="password" name="password" autoComplete="new-password" minLength={10} placeholder="New password" required />
                      </ActionForm>
                    </details>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
