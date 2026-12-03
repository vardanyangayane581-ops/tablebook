import { useToast } from '../lib/toast.js'

export default function Toast() {
  const { text, show } = useToast()
  return (
    <div id="toast" className={'toast' + (show ? ' show' : '')} role="status">
      {text}
    </div>
  )
}
