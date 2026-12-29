// Vault-only face enrollment: a name + 1–3 photos → the worker computes
// ArcFace embeddings from the photo URLs at session start. The parent
// page owns the faces list (it also goes into POST /start), so this
// panel just renders it + calls back after every mutation.

import { useState } from 'react'
import { Input, Upload, Modal } from 'antd'
import { UserAddOutlined, DeleteOutlined, PictureOutlined, LockOutlined } from '@ant-design/icons'
import Button from '../ui/Button'
import { notice } from '../../lib/notice'
import { enrollFace, deleteFace } from './api'
import { Arrive } from '../redesign/motion'

export default function FaceEnrollment({ faces, onChanged }) {
  const [name, setName] = useState('')
  const [files, setFiles] = useState([])
  const [submitting, setSubmitting] = useState(false)

  const beforeUpload = (file) => {
    if (!file.type?.startsWith('image/')) {
      notice.error('Face photos must be images')
      return Upload.LIST_IGNORE
    }
    setFiles(prev => (prev.length >= 3 ? prev : [...prev, file]))
    // Returning false keeps antd Upload from posting anywhere itself —
    // we batch the files into one multipart request on submit.
    return false
  }

  const submit = async () => {
    const trimmed = name.trim()
    if (!trimmed || !files.length) return
    setSubmitting(true)
    try {
      await enrollFace(trimmed, files)
      setName('')
      setFiles([])
      await onChanged()
      notice.success(`Enrolled ${trimmed}`)
    } catch (e) {
      notice.error(e.message || 'Enrollment failed')
    } finally {
      setSubmitting(false)
    }
  }

  const requestDelete = (face) => {
    Modal.confirm({
      title: `Remove ${face.name}?`,
      content: 'Their photos are deleted and future sessions stop recognising them.',
      okText: 'Remove',
      okType: 'danger',
      okButtonProps: { danger: true },
      cancelText: 'Back',
      autoFocusButton: 'cancel',
      centered: true,
      onOk: async () => {
        try {
          await deleteFace(face.id)
          await onChanged()
        } catch (e) {
          notice.error(e.message || 'Delete failed')
        }
      },
    })
  }

  return (
    <div className='glass-surface rounded-card p-5 sm:p-6'>
      <p className='text-[10px] uppercase tracking-wider text-ink-3 font-mono mb-3 inline-flex items-center gap-1.5'>
        <LockOutlined aria-hidden /> Face enrollment · Vault
      </p>

      <div className='grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_auto] gap-3 items-start'>
        <div className='space-y-3'>
          <Input
            size='large'
            prefix={<UserAddOutlined className='text-ink-3' />}
            placeholder='Name — how the overlay labels this person'
            value={name}
            maxLength={60}
            onChange={(e) => setName(e.target.value)}
            onPressEnter={submit}
          />
          <div className='flex flex-wrap items-center gap-2'>
            <Upload
              accept='image/*'
              multiple
              maxCount={3}
              beforeUpload={beforeUpload}
              showUploadList={false}
              disabled={files.length >= 3}>
              <Button icon={<PictureOutlined />} disabled={files.length >= 3}>
                Add photo {files.length}/3
              </Button>
            </Upload>
            {files.map((f, i) => (
              <span key={`${f.name}-${i}`} className='mo-pop inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-line bg-surface-1/60 text-[11px] font-mono text-ink-2 max-w-[14rem]'>
                <span className='truncate' title={f.name}>{f.name}</span>
                <button
                  type='button'
                  aria-label={`Remove ${f.name}`}
                  onClick={() => setFiles(prev => prev.filter((_, idx) => idx !== i))}
                  className='text-ink-3 hover:text-rose-brand min-w-[32px] min-h-[32px] -my-1 -mr-2 inline-flex items-center justify-center'>
                  ✕
                </button>
              </span>
            ))}
          </div>
        </div>
        <Button
          variant='primary'
          onClick={submit}
          loading={submitting}
          disabled={submitting || !name.trim() || !files.length}
          className='min-h-[44px]'>
          Enroll face
        </Button>
      </div>

      {faces.length > 0 && (
        <Arrive watch={faces.map(f => f.id).join()}>
        <div className='mt-4 flex flex-wrap gap-2'>
          {faces.map(f => (
            <span key={f.id} className='inline-flex items-center gap-2 pl-3 pr-1.5 py-1 rounded-full border border-accent-rose/40 bg-accent-rose/10 text-xs font-semibold text-rose-brand'>
              {f.name}
              <span className='text-[10px] font-mono opacity-70'>{(f.urls || f.photo_urls || []).length || 1} photo{((f.urls || f.photo_urls || []).length || 1) > 1 ? 's' : ''}</span>
              <button
                type='button'
                aria-label={`Delete ${f.name}`}
                onClick={() => requestDelete(f)}
                className='min-w-[36px] min-h-[36px] -my-1 inline-flex items-center justify-center rounded-full hover:bg-accent-rose/20'>
                <DeleteOutlined className='text-[11px]' />
              </button>
            </span>
          ))}
        </div>
        </Arrive>
      )}
      <p className='text-[10px] text-ink-3 mt-3'>
        Enrolled faces ride along when a session starts — the worker embeds the photos once, then matches live.
      </p>
    </div>
  )
}
