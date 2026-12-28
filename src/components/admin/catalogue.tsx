'use client';
import { useState } from 'react';
import { Plus } from 'lucide-react';
import { money, type Offer, type Specialty } from '@/lib/patient';
import { Button, Checkbox, SelectField, TextField } from '../ui';
import { PageTitle, ServiceIcon } from '../patient/shared';
import {
  Active,
  Details,
  Editor,
  Line,
  NameField,
  SearchTable,
  Tabs,
  split,
  text,
  useAdmin,
} from './common';

type Section = 'services' | 'categories' | 'packages';
const categoryOf = (o: Offer) => o.categoryId ?? o.specialty;
export function Catalogue({ section }: { section: Section }) {
  const { data, can, doctor, offer } = useAdmin();
  const [id, select] = useState<string | null>(null);
  const close = () => select(null);
  const categories = section === 'categories';
  const pack = section === 'packages';
  const title = pack ? 'package' : categories ? 'category' : 'service';
  const tabs: [string, string][] = [
    ['services', 'Services'],
    ['categories', 'Categories'],
    ['packages', 'Packages'],
  ];
  if (can('billing')) tabs.push(['purchases', 'Purchased packages']);
  const category = data.categories.find((c) => c.id === id);
  const edit = (id: string) => (
    <Button key="edit" variant="secondary" onClick={() => select(id)}>
      Edit
    </Button>
  );
  return (
    <>
      <PageTitle title="Catalogue">
        <Button variant="dark" onClick={() => select('')}>
          <Plus size={18} />
          Add {title}
        </Button>
      </PageTitle>
      <Tabs items={tabs} active={section} />
      {categories ? (
        <SearchTable
          label="categories"
          columns={['Category', 'Services', 'Packages', 'Manage']}
          rows={data.categories.map((c) => {
            const items = data.catalog.offers.filter((o) => categoryOf(o) === c.id);
            return {
              id: c.id,
              match: c.name,
              cells: [
                <Line key="name" title={c.name} />,
                items.filter((o) => o.visits === 1).length,
                items.filter((o) => o.visits > 1).length,
                edit(c.id),
              ],
            };
          })}
        />
      ) : (
        <SearchTable
          label={section}
          columns={[
            pack ? 'Package' : 'Service',
            'Doctors',
            pack ? 'Coverage' : 'Duration',
            'Price',
            'Status',
            'Manage',
          ]}
          rows={data.catalog.offers
            .filter((o) => o.visits > 1 === pack)
            .map((o) => {
              const cat = data.categories.find((c) => c.id === categoryOf(o))?.name;
              const names = o.doctorIds.map((id) => doctor(id).name).join(', ');
              return {
                id: o.id,
                match: [o.name, names, cat].join(' '),
                cells: [
                  <div key="offer" className="flex items-center gap-3">
                    <ServiceIcon offer={o} />
                    <Line title={o.name} detail={cat} />
                  </div>,
                  names,
                  pack ? o.visits + ' visits · ' + o.validity + ' days' : o.minutes + ' min',
                  money(o.price),
                  <Active key="state" inactive={o.inactive} />,
                  edit(o.id),
                ],
              };
            })}
        />
      )}
      {id !== null &&
        (categories ? (
          <Editor
            title={(id ? 'Edit' : 'Add') + ' category'}
            close={close}
            command={(f) => ({ type: 'category', category: { id, name: text(f, 'name') } })}
          >
            <NameField name={category?.name} label="Category name" />
          </Editor>
        ) : (
          <OfferForm item={offer(id)} pack={pack} close={close} />
        ))}
    </>
  );
}
function OfferForm({ item, pack, close }: { item?: Offer; pack: boolean; close: () => void }) {
  const { data } = useAdmin();
  return (
    <Editor
      close={close}
      title={(item ? 'Edit ' : 'Add ') + (pack ? 'package' : 'service')}
      command={(f) => {
        const categoryId = text(f, 'category');
        const specialty = ['heart', 'bones', 'skin', 'primary'].includes(categoryId)
          ? (categoryId as Specialty)
          : 'primary';
        return {
          type: 'offer',
          offer: {
            id: item?.id ?? '',
            name: text(f, 'name'),
            specialty,
            categoryId,
            description: text(f, 'description'),
            includes: split(f, 'includes'),
            minutes: Number(f.get('minutes')),
            price: Number(f.get('price')),
            visits: pack ? Number(f.get('visits')) : 1,
            validity: Number(f.get('validity')),
            doctorIds: f.getAll('doctors').map(String),
            inactive: f.has('inactive'),
          },
        };
      }}
    >
      <NameField name={item?.name} />
      <SelectField
        label="Category"
        name="category"
        required
        defaultValue={item ? categoryOf(item) : ''}
      >
        <option value="">Choose a category</option>
        {data.categories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </SelectField>
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField
          id="price"
          label="Price (₹)"
          type="number"
          min={1}
          max={1000000}
          required
          defaultValue={item?.price}
        />
        <TextField
          id="minutes"
          label="Minutes per visit"
          type="number"
          min={15}
          max={60}
          required
          defaultValue={item?.minutes ?? 30}
        />
        {pack && (
          <>
            <TextField
              id="visits"
              label="Number of visits"
              type="number"
              required
              min={2}
              max={100}
              defaultValue={item?.visits}
            />
            <TextField
              id="validity"
              label="Validity in days"
              type="number"
              required
              min={1}
              max={1095}
              defaultValue={item?.validity}
            />
          </>
        )}
      </div>
      <Details label="Description" name="description" value={item?.description} />
      <TextField
        id="includes"
        label="Included items (comma separated)"
        maxLength={500}
        required
        defaultValue={item?.includes.join(', ')}
      />
      <fieldset>
        <legend className="text-sm font-medium">Choose at least one doctor</legend>
        <div className="grid sm:grid-cols-2">
          {data.catalog.doctors
            .filter((d) => !d.inactive)
            .map((d) => (
              <Checkbox
                key={d.id}
                name="doctors"
                value={d.id}
                label={d.name}
                defaultChecked={item?.doctorIds.includes(d.id)}
              />
            ))}
        </div>
      </fieldset>
      <Checkbox name="inactive" label="Inactive" defaultChecked={item?.inactive} />
    </Editor>
  );
}
