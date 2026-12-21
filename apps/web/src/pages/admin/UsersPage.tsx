/**
 * FILE: apps/web/src/pages/admin/UsersPage.tsx
 * PURPOSE: Admin table to change any user's role (student, counsellor, expert, admin).
 * USED BY: App.tsx (admin, page "users").
 *
 * HOW TO CHANGE (quick edits):
 *  - To list other roles -> edit the role options in the <select>.
 *  - The role rules (cannot change own role etc.) are in apps/api/src/services/career.service.ts `setRole`.
 */
import { useState } from 'react';
import { Check } from 'lucide-react';
import { type User, type Role } from '../../../../../packages/shared/index';
import { api } from '../../api/apiClient';
import { roleLabel } from '../../lib/formatters';
import { Button } from '../../components/Button';
import { PageHeading } from '../../components/PageHeading';

/** Admin table for changing user roles. */
export function UsersPage({
  users,
  self,
  busy,
  act,
}: {
  users: User[];
  self: string;
  busy: boolean;
  act: (f: () => Promise<unknown>, s?: string) => void;
}) {
  const [roles, setRoles] = useState<Record<string, Role>>({});
  return (
    <>
      <PageHeading title="The right access for each person" eyebrow="USER MANAGEMENT">
        Public registration always creates students. Assign staff permissions deliberately.
      </PageHeading>
      <div className="panel table-scroll">
        <table>
          <thead>
            <tr>
              <th>Account</th>
              <th>Current role</th>
              <th>Assign role</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>
                  <strong>
                    {u.name}
                    {u.id === self ? ' (you)' : ''}
                  </strong>
                  <small>{u.email}</small>
                </td>
                <td>{roleLabel[u.role]}</td>
                <td>
                  <select
                    aria-label={`Role for ${u.name}`}
                    value={roles[u.id] ?? u.role}
                    disabled={u.id === self || busy}
                    onChange={(e) => setRoles({ ...roles, [u.id]: e.target.value as Role })}
                  >
                    {Object.entries(roleLabel).map(([r, label]) => (
                      <option key={r} value={r}>
                        {label}
                      </option>
                    ))}
                  </select>
                </td>
                <td>
                  <Button
                    disabled={u.id === self || busy || !roles[u.id] || roles[u.id] === u.role}
                    onClick={() =>
                      act(
                        () => api(`/admin/users/${u.id}/role`, 'PATCH', { role: roles[u.id] }),
                        'Role updated.',
                      )
                    }
                  >
                    Save
                    <Check size={14} />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
