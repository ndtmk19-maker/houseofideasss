const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Algiers', ...o })
const at = (iso: string) => new Date(`${iso}T12:00:00+01:00`)

export const longDate = (iso: string) => fmt({ day: 'numeric', month: 'long', year: 'numeric' }).format(at(iso))
export const shortDate = (iso: string) => fmt({ day: '2-digit', month: 'short', year: 'numeric' }).format(at(iso))
export const dayMonth = (iso: string) => fmt({ day: '2-digit', month: 'short' }).format(at(iso))
export const year = (iso: string) => iso.slice(0, 4)
