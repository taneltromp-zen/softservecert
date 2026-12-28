import { supabase } from './supabase'

// Opened from the link in a reminder email. A button, not the page load, does it,
// because mail scanners open links on their own.
const token = new URLSearchParams(location.search).get('t') || ''
const button = document.getElementById('go')
const msg = document.getElementById('msg')

const say = (text, error) => {
  msg.hidden = false
  msg.className = error ? 'err' : ''
  msg.textContent = text
}
const BAD_LINK = 'This link is incomplete or no longer valid. Email daniel@softservecert.com and we will stop the reminders.'

if (!supabase || !/^[0-9a-f-]{36}$/i.test(token)) {
  button.hidden = true
  say(BAD_LINK, true)
}

button.addEventListener('click', async () => {
  button.disabled = true
  const { data, error } = await supabase.rpc('stop_reminders', { p_token: token })
  if (error) {
    button.disabled = false
    say('That did not work. Please try again.', true)
    return
  }
  button.hidden = true
  if (data) say('Done. You will get no more reminder emails from SoftServeCert.')
  else say(BAD_LINK, true)
})
