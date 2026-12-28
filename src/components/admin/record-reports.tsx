'use client';
import { useEffect, useId, useState, type ReactNode } from 'react';
import Image from 'next/image';
import { CloudUpload, Download, FileImage, FileText, X } from 'lucide-react';
import {
  acceptedReports,
  reportLimit,
  maxReportMB,
  reportError,
  reportSize,
  type Report,
} from '@/lib/reports';
import { adminService } from '@/lib/services/admin-service';
import { displayDate } from '@/lib/patient';
import type { Entry } from '@/lib/admin';
import { Modal } from '../feedback';
import { Button, TextField } from '../ui';
import { Message } from '../patient/shared';
import { Editor, text, useAdmin } from './common';
import { PatientLabel, PatientPicker } from './patient-picker';

function ReportRow({ file, children }: { file: Report; children: ReactNode }) {
  const Icon = file.type.startsWith('image/') ? FileImage : FileText;
  return (
    <li className="flex items-center gap-3 border-b border-gray-100 py-2 last:border-none">
      <span className="grid size-10 shrink-0 place-items-center rounded-md bg-primary-soft text-focus">
        <Icon size={20} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{file.name}</p>
        <p className="text-xs text-gray-500">{reportSize(file.size)}</p>
      </div>
      {children}
    </li>
  );
}

function UploadReports({ files, change }: { files: File[]; change: (files: File[]) => void }) {
  const id = useId();
  const [error, setError] = useState('');
  const [over, setOver] = useState(false);
  function add(list: FileList) {
    if (!list.length) return;
    const next = [...files, ...Array.from(list)];
    const issue = reportError(next);
    setError(issue);
    if (!issue) change(next);
  }
  return (
    <div>
      <p className="mb-2 text-sm font-medium">Reports</p>
      <label
        className={
          'flex cursor-pointer flex-wrap items-center gap-3 rounded-md border border-dashed border-gray-500 p-4 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus ' +
          (over ? 'bg-primary-soft outline-2 outline-focus' : 'bg-gray-50 hover:bg-primary-soft')
        }
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          add(e.dataTransfer.files);
        }}
      >
        <input
          type="file"
          multiple
          aria-label="Attach reports"
          aria-describedby={id}
          accept={acceptedReports}
          className="sr-only"
          onChange={(e) => {
            if (e.target.files) add(e.target.files);
            e.target.value = '';
          }}
        />
        <span className="pointer-events-none grid size-10 shrink-0 place-items-center rounded-full bg-primary-soft text-focus">
          <CloudUpload size={20} />
        </span>
        <span className="pointer-events-none flex-1 text-sm">
          <span className="font-semibold text-focus">Choose files</span> or drop them here
          <span id={id} className="mt-1 block text-xs text-gray-500">
            PDF, JPG, PNG, WebP or DOCX · Up to {reportLimit} files, {maxReportMB} MB each
          </span>
        </span>
      </label>
      <Message error={error} />
      <ul aria-label="Attached reports" aria-live="polite">
        {files.map((file) => (
          <ReportRow key={file.name} file={file}>
            <button
              className="icon-btn"
              type="button"
              aria-label={'Remove ' + file.name}
              onClick={() => {
                setError('');
                change(files.filter((f) => f !== file));
              }}
            >
              <X size={18} />
            </button>
          </ReportRow>
        ))}
      </ul>
      <p className="mt-2 text-xs text-gray-500">
        Saved in this browser only. Use fictional reports for this demo.
      </p>
    </div>
  );
}

export function AddRecord({ close }: { close: () => void }) {
  const { data } = useAdmin();
  const [files, setFiles] = useState<File[]>([]);
  return (
    <Editor
      title="Add record"
      close={close}
      command={(f) => ({
        type: 'record',
        patientId: text(f, 'patient'),
        title: text(f, 'title'),
        body: text(f, 'body'),
        files,
      })}
    >
      <PatientPicker patients={data.patients} />
      <TextField
        id="title"
        label="Title"
        required
        maxLength={100}
        pattern=".*\S.*"
        placeholder="e.g. Blood test results"
      />
      <label className="block text-sm font-medium">
        Record details
        <textarea
          className="field mt-2 block min-h-20 py-2"
          aria-label="Record details"
          placeholder="Add notes or attach a report below"
          maxLength={2000}
          name="body"
          required={!files.length}
        />
      </label>
      <UploadReports files={files} change={setFiles} />
    </Editor>
  );
}

export function SavedReports({
  id,
  files,
  show,
  load = adminService.reports,
}: {
  id: string;
  files: Report[];
  show?: (value: boolean) => void;
  load?: (id: string) => Promise<File[]>;
}) {
  const [urls, setUrls] = useState<string[]>([]);
  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useState(0);
  const [index, select] = useState<number | null>(null);
  useEffect(() => {
    let active = true;
    let links: string[] = [];
    load(id)
      .then((saved) => {
        if (!active) return;
        links = saved.map((file) => URL.createObjectURL(file));
        setUrls(links);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
      links.forEach((link) => URL.revokeObjectURL(link));
    };
  }, [id, attempt, load]);
  if (failed)
    return (
      <div className="space-y-2">
        <p role="alert" className="text-sm text-error">
          Reports could not be opened. Check this browser’s storage.
        </p>
        <Button
          variant="secondary"
          onClick={() => {
            setFailed(false);
            retry(attempt + 1);
          }}
        >
          Try again
        </Button>
      </div>
    );
  return (
    <section className="space-y-2">
      <h3 className="text-sm font-semibold">Reports ({files.length})</h3>
      {!urls.length ? (
        <p className="muted" role="status">
          Opening reports…
        </p>
      ) : (
        <ul>
          {files.map((file, i) => {
            const preview = file.type === 'application/pdf' || file.type.startsWith('image/');
            return (
              <ReportRow key={file.name} file={file}>
                {preview && (
                  <button
                    type="button"
                    className="inline-link"
                    aria-label={(index === i ? 'Hide ' : 'Preview ') + file.name}
                    aria-expanded={index === i}
                    onClick={() => {
                      show?.(i !== index);
                      select(i === index ? null : i);
                    }}
                  >
                    {index === i ? 'Hide' : 'Preview'}
                  </button>
                )}
                <a
                  aria-label={'Download ' + file.name}
                  title="Download"
                  href={urls[i]}
                  download={file.name}
                  className="icon-btn"
                >
                  <Download size={18} />
                </a>
              </ReportRow>
            );
          })}
        </ul>
      )}
      {index !== null && urls[index] && (
        <div className="relative h-[var(--report-height)] overflow-hidden rounded-md bg-gray-50">
          {files[index].type === 'application/pdf' ? (
            <object
              type="application/pdf"
              data={urls[index]}
              className="size-full"
              aria-label={files[index].name}
            >
              <p className="muted p-4">Download this PDF to view it on your device.</p>
            </object>
          ) : (
            <Image
              unoptimized
              fill
              className="object-contain"
              src={urls[index]}
              alt={files[index].name}
            />
          )}
        </div>
      )}
    </section>
  );
}

export function RecordDetails({ entry, close }: { entry: Entry; close: () => void }) {
  const { patient } = useAdmin();
  const [wide, show] = useState(false);
  return (
    <Modal open wide={wide} title={entry.title} onClose={close}>
      <div className="space-y-4">
        <PatientLabel patient={patient(entry.patientId)} />
        <p className="muted">
          {entry.author} · {displayDate(entry.date)}
        </p>
        {entry.body && <p className="whitespace-pre-wrap">{entry.body}</p>}
        {!!entry.reports?.length && (
          <SavedReports id={entry.id} files={entry.reports} show={show} />
        )}
      </div>
    </Modal>
  );
}
