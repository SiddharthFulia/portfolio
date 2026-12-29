// Vault-only face enrollment: a name + 1–3 photos → the worker computes
// ArcFace embeddings from the photo URLs at session start. The parent
// page owns the faces list (it also goes into POST /start), so this
// panel just renders it + calls back after every mutation.

import { useEffect, useMemo, useState } from 'react'
import { Input, Upload, Modal } from 'antd'
import { CloseOutlined, DeleteOutlined, PlusOutlined } from '@ant-design/icons'
import { Button } from '../ui'
import { Panel } from '../vision/Stage'
import { notice } from '../../lib/notice'
import { enrollFace, deleteFace } from './api'
import { Arrive } from '../redesign/motion'

export default function FaceEnrollment({ faces, onChanged }) {
  const [name, setName] = useState('')
  const [files, setFiles] = useState([])
  const [submitting, setSubmitting] = useState(false)
  const shots = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files])
  useEffect(() => () => shots.forEach((u) => URL.revokeObjectURL(u)), [shots])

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
    <Panel>
      <h2 className='text-[20px] font-bold tracking-tight'>People it knows by name</h2>
      <p className='mt-1.5 max-w-[56ch] text-[15px] leading-snug text-ink-2'>Add a name and up to three clear photos. Switch on Known faces and their names appear on the video.</p>

      {faces.length > 0 && (
        <Arrive watch={faces.map(f => f.id).join()}>
          <ul className='mt-5 flex flex-wrap gap-3'>
            {faces.map(f => {
              const urls = f.urls || f.photo_urls || []
              const n = urls.length || 1
              return (
                <li key={f.id} className='flex items-center gap-3 rounded-2xl bg-ink-1/[0.045] py-2 pl-2 pr-1.5'>
                  {urls[0]
                    ? <img src={urls[0]} alt='' className='h-11 w-11 rounded-xl object-cover' />
                    : <span aria-hidden className='grid h-11 w-11 place-items-center rounded-xl bg-ink-1/10 text-[18px] font-bold'>{f.name?.[0]?.toUpperCase()}</span>}
                  <span>
                    <b className='block text-[16px] font-semibold leading-tight'>{f.name}</b>
                    <span className='text-[14px] text-ink-2'>{n} photo{n > 1 ? 's' : ''}</span>
                  </span>
                  <Button variant='subtle' aria-label={`Delete ${f.name}`} onClick={() => requestDelete(f)} icon={<DeleteOutlined />} className='!h-11 !w-11 !rounded-full' />
                </li>
              )
            })}
          </ul>
        </Arrive>
      )}

      <div className='mt-5 flex flex-wrap items-end gap-3'>
        <label className='min-w-0 flex-[1_1_240px]'>
          <span className='mb-1.5 block text-[15px] font-medium'>Name</span>
          <Input size='large' placeholder='As it should appear on the video' value={name} maxLength={60} onChange={(e) => setName(e.target.value)} onPressEnter={submit} />
        </label>
        <div className='flex items-center gap-4'>
          {files.map((f, i) => (
            <span key={`${f.name}-${i}`} className='mo-pop relative h-11 w-11'>
              <img src={shots[i]} alt={f.name} className='h-full w-full rounded-xl object-cover' />
              <Button variant='secondary' aria-label={`Remove ${f.name}`} onClick={() => setFiles(prev => prev.filter((_, idx) => idx !== i))} icon={<CloseOutlined className='!text-[10px]' />} className='film-off' />
            </span>
          ))}
          {files.length < 3 && (
            <Upload accept='image/*' multiple maxCount={3} beforeUpload={beforeUpload} showUploadList={false}>
              <Button size='large' icon={<PlusOutlined />}>{files.length ? 'Another' : 'Add photos'}</Button>
            </Upload>
          )}
        </div>
        <Button variant='primary' size='large' onClick={submit} loading={submitting} disabled={submitting || !name.trim() || !files.length}>Save this person</Button>
      </div>
    </Panel>
  )
}
