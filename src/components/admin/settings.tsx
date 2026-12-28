'use client';
import { useState } from 'react';
import { Plus } from 'lucide-react';
import { rights, type Right } from '@/lib/admin';
import { Button, Checkbox, SelectField, TextField } from '../ui';
import { PageTitle, Message } from '../patient/shared';
import {
  Active,
  Editor,
  Line,
  NameField,
  SearchTable,
  Tabs,
  text,
  useAdmin,
  useSave,
} from './common';

type Section = 'staff' | 'roles' | 'policies' | 'audit' | 'notifications';
export function SettingsPage({ section }: { section: Section }) {
  const { can } = useAdmin();
  const [id, select] = useState<string | null>(null);
  const member = section === 'staff';
  const people = member || section === 'roles';
  const notify = section === 'notifications';
  return (
    <>
      <PageTitle title={can('settings') ? 'Administration' : 'Notification history'}>
        {people && (
          <Button variant="dark" onClick={() => select('')}>
            <Plus size={18} />
            {member ? 'Add staff member' : 'Add role'}
          </Button>
        )}
      </PageTitle>
      {can('settings') && (
        <Tabs
          active={section}
          items={[
            ['staff', 'Staff'],
            ['roles', 'Roles and permissions'],
            ['policies', 'Policies'],
            ['notifications', 'Notification history'],
            ['audit', 'Audit log'],
          ]}
        />
      )}
      {people ? (
        <Team member={member} select={select} id={id} />
      ) : section === 'policies' ? (
        <Policies />
      ) : (
        <Activity notify={notify} />
      )}
    </>
  );
}

function Team({
  member,
  id,
  select,
}: {
  member: boolean;
  id: string | null;
  select: (id: string | null) => void;
}) {
  const { data } = useAdmin();
  const close = () => select(null);
  const person = data.team.find((m) => m.id === id);
  const role = data.roles.find((r) => r.id === id);
  const edit = (id: string) => (
    <Button key="edit" variant="secondary" onClick={() => select(id)}>
      Edit
    </Button>
  );
  return (
    <>
      {member ? (
        <SearchTable
          label="staff"
          columns={['Staff member', 'Role', 'Access', 'Manage']}
          rows={data.team.map((m) => {
            const name = data.roles.find((r) => r.id === m.roleId)!.name;
            return {
              id: m.id,
              match: [m.name, m.email, name].join(' '),
              cells: [
                <Line key="person" title={m.name} detail={m.email} />,
                name,
                <Active key="status" inactive={m.disabled} />,
                m.id === 'owner' ? 'Owner' : edit(m.id),
              ],
            };
          })}
        />
      ) : (
        <SearchTable
          label="roles"
          columns={['Role', 'Staff', 'Permissions', 'Manage']}
          rows={data.roles.map((r) => {
            const permissions = r.rights.map((k) => rights[k]).join(' · ');
            return {
              id: r.id,
              match: r.name + ' ' + permissions,
              cells: [
                <Line key="name" title={r.name} />,
                data.team.filter((m) => m.roleId === r.id).length,
                permissions,
                r.id === 'admin' ? 'Owner' : edit(r.id),
              ],
            };
          })}
        />
      )}
      {id !== null &&
        (member ? (
          <Editor
            title={person ? 'Edit staff member' : 'Add staff member'}
            close={close}
            command={(f) => ({
              type: 'member',
              member: {
                id,
                name: text(f, 'name'),
                email: text(f, 'email'),
                roleId: text(f, 'role'),
                disabled: f.has('disabled'),
              },
            })}
          >
            <NameField name={person?.name} label="Full name" />
            <TextField
              id="email"
              type="email"
              label="Email"
              maxLength={160}
              required
              defaultValue={person?.email}
            />
            <SelectField label="Role" name="role" required defaultValue={person?.roleId ?? ''}>
              <option value="">Choose a role</option>
              {data.roles
                .filter((r) => r.id !== 'admin')
                .map((r) => (
                  <option value={r.id} key={r.id}>
                    {r.name}
                  </option>
                ))}
            </SelectField>
            <Checkbox label="Disable access" name="disabled" defaultChecked={person?.disabled} />
            <p className="muted">Enabled staff appear in the demo account menu.</p>
          </Editor>
        ) : (
          <Editor
            title={role ? 'Edit role' : 'Add role'}
            close={close}
            command={(f) => ({
              type: 'role',
              role: { id, name: text(f, 'name'), rights: f.getAll('rights') as Right[] },
            })}
          >
            <NameField label="Role name" name={role?.name} />
            <fieldset>
              <legend className="text-sm font-medium">Permissions</legend>
              <div className="grid">
                {(Object.keys(rights) as Right[])
                  .filter((k) => k !== 'settings')
                  .map((k) => (
                    <Checkbox
                      key={k}
                      name="rights"
                      label={rights[k]}
                      value={k}
                      defaultChecked={role?.rights.includes(k)}
                    />
                  ))}
              </div>
            </fieldset>
            <p className="muted">
              Staff can view the calendar. Only the administrator can manage policies, staff and
              logs.
            </p>
          </Editor>
        ))}
    </>
  );
}
function Policies() {
  const { data } = useAdmin();
  const { save, busy, error } = useSave(() => {});
  return (
    <section className="panel max-w-reading space-y-5">
      <h2 className="title">Cancellations and refunds</h2>
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          save(
            {
              type: 'policy',
              policy: { notice: Number(f.get('notice')), days: Number(f.get('days')) },
            },
            'Policy updated',
          );
        }}
      >
        <TextField
          id="notice"
          type="number"
          required
          label="Minimum cancellation notice (hours)"
          min={0}
          max={168}
          defaultValue={data.policy.notice}
        />
        <p className="muted">
          Choose 0–168 hours. Zero allows cancellations until the start of a visit. Unpaid bookings
          can be cancelled before the visit.
        </p>
        <TextField
          id="days"
          type="number"
          required
          label="Refund processing time (days)"
          min={1}
          max={30}
          defaultValue={data.policy.days}
        />
        <p className="muted">
          Choose 1–30 days. Eligible payments are refunded in full. Package credits return to the
          balance. Partially used packages are nonrefundable.
        </p>
        <Message error={error} />
        <Button variant="dark" type="submit" loading={busy}>
          Save policy
        </Button>
      </form>
    </section>
  );
}
function Activity({ notify }: { notify: boolean }) {
  const { data } = useAdmin();
  return (
    <>
      {notify && (
        <p className="muted mb-4">
          Simulated clinic notifications. No email or text messages are sent.
        </p>
      )}
      <SearchTable
        label={notify ? 'notifications' : 'audit entries'}
        columns={[
          'Date and time',
          notify ? 'Recipient' : 'Source',
          notify ? 'Notification' : 'Action',
          'Details',
        ]}
        rows={data.logs
          .filter((l) => !notify || l.recipient)
          .map((l) => ({
            id: l.id,
            match: [l.actor, l.action, l.recipient, l.detail].join(' '),
            cells: [
              new Date(l.at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }),
              notify ? l.recipient : l.actor,
              l.action,
              l.detail + (!notify && l.recipient ? ' · ' + l.recipient : ''),
            ],
          }))}
      />
    </>
  );
}
