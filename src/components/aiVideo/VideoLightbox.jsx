// Play one library video large. Shared by the realism and editor libraries.
import { Modal } from 'antd'
import { DownloadOutlined } from '@ant-design/icons'
import { Button } from '../ui'
import { notice } from '../../lib/notice'
import saveVideo from './saveVideo'
import { Result } from '../redesign/motion'

export default function VideoLightbox({ video, onClose }) {
  return (
    <Modal open={!!video} onCancel={onClose} footer={null} centered width={1040} destroyOnHidden
      title={<span className="block truncate pr-8">{video?.title}</span>}>
      {video && (
        <>
          <Result on={video.url} how="letterbox"><video src={video.url} controls autoPlay playsInline className="block w-full max-h-[70vh] rounded-xl bg-black" /></Result>
          <div className="mt-4 flex justify-end">
            <Button size="large" icon={<DownloadOutlined />}
              onClick={() => saveVideo(video.url, `${video.title || 'video'}.mp4`).catch((e) => notice.error(e.message))}>
              Download
            </Button>
          </div>
        </>
      )}
    </Modal>
  )
}
