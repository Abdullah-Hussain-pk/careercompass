/**
 * FILE: apps/web/src/pages/admin/KnowledgeBasePage.tsx
 * PURPOSE: Admin list of all careers with search and an Add/Edit button.
 * USED BY: App.tsx (admin, page "knowledge").
 *
 * HOW TO CHANGE (quick edits):
 *  - To change the search -> the `.filter(... includes(search ...))` line.
 *  - To change the title -> <PageHeading title="Career knowledge base">.
 */
import { useState } from 'react';
import { ArrowUpRight, Search, Plus } from 'lucide-react';
import { type Career } from '../../../../../packages/shared/index';
import { api } from '../../api/apiClient';
import { Button } from '../../components/Button';
import { PageHeading } from '../../components/PageHeading';
import { CareerEditorPage, blankCareer } from './CareerEditorPage';

/** Admin career list with search and add/edit. */
export function KnowledgeBasePage({
  careers,
  busy,
  act,
}: {
  careers: Career[];
  busy: boolean;
  act: (f: () => Promise<unknown>, s?: string) => void;
}) {
  const [editing, setEditing] = useState<Career>(),
    [search, setSearch] = useState('');
  return (
    <>
      <PageHeading
        title="Career knowledge base"
        eyebrow="CONTENT MANAGEMENT"
        action={
          <Button className="primary" onClick={() => setEditing(blankCareer())}>
            <Plus size={17} />
            Add career
          </Button>
        }
      >
        Maintain the career profiles that drive every recommendation.
      </PageHeading>
      <div className="panel">
        <div className="section-head">
          <h2>{careers.length} career profiles</h2>
          <label className="search-box">
            <Search size={16} />
            <input
              placeholder="Find a career"
              aria-label="Search knowledge base"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Career</th>
                <th>Field</th>
                <th>Required skills</th>
                <th>Status</th>
                <th>Content review</th>
                <th>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {careers
                .filter((c) => c.title.toLowerCase().includes(search.toLowerCase()))
                .map((c) => (
                  <tr key={c.id}>
                    <td>
                      <strong>{c.title}</strong>
                      <small>{c.id}</small>
                    </td>
                    <td>{c.category}</td>
                    <td>{Object.keys(c.skills).length}</td>
                    <td>
                      <span className={`status ${c.active ? 'available' : 'cancelled'}`}>
                        {c.active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      <span className="subtle">
                        {c.reviewStatus.startsWith('Starter') ? 'Review needed' : 'Reviewed'}
                      </span>
                    </td>
                    <td>
                      <Button onClick={() => setEditing(c)}>
                        Edit
                        <ArrowUpRight size={14} />
                      </Button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
      {editing ? (
        <CareerEditorPage
          career={editing}
          busy={busy}
          onClose={() => setEditing(undefined)}
          onSave={(c) =>
            act(async () => {
              await api(
                `/admin/careers${editing.id ? `/${editing.id}` : ''}`,
                editing.id ? 'PUT' : 'POST',
                c,
              );
              setEditing(undefined);
            }, 'Career profile saved.')
          }
        />
      ) : null}
    </>
  );
}
