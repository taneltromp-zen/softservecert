import { supabase } from './supabase'

const TYPES = ['magiclink', 'email', 'signup', 'invite', 'recovery', 'email_change']
const params = new URLSearchParams(location.search)
const token_hash = params.get('token_hash') || ''
const type = TYPES.includes(params.get('type')) ? params.get('type') : 'magiclink'
const button = document.getElementById('go')
const msg = document.getElementById('msg')

const fail = (text) => {
  msg.hidden = false
  msg.textContent = text
  button.hidden = true
}

if (!supabase || !token_hash) fail('This sign-in link is incomplete. Go back to SoftServeCert and request a new one.')

button.addEventListener('click', async () => {
  button.disabled = true
  button.textContent = 'Signing in…'
  const { error } = await supabase.auth.verifyOtp({ token_hash, type })
  if (error) {
    button.disabled = false
    button.textContent = 'Sign in'
    msg.hidden = false
    msg.textContent = 'This link was already used or has expired. Request a new one from the site.'
    return
  }
  location.replace('/#generator')
})
