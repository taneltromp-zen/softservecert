import { supabase } from './supabase'

// How far people get in the certificate form, as daily totals in our own
// database (form_step_counts). Nothing about the visitor or what they typed is
// sent: only the step and whether the screen is phone-sized. See /privacy.
const counted = new Set()

// Each step counts once per page load. Steps are listed in the migration.
export function countStep(step) {
  if (!supabase || counted.has(step)) return
  counted.add(step)
  const phone = window.matchMedia('(max-width: 860px)').matches
  // A lost count doesn't matter to the technician, so failures are ignored.
  supabase.rpc('count_form_step', { p_step: step, p_phone: phone }).then(() => {}, () => {})
}
