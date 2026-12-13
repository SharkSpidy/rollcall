import type { CallSheet } from '../types/callSheet'
import { buildTimeline, displayTitle, formatDateLong, formatTime12, sortedCast } from '../utils/timeline'

/**
 * The printed call sheet, modeled on a production call sheet.
 *
 * It is rendered from the sheet data alone. It never reads the screen filter,
 * the mobile tab or any other UI state, so a printout always contains the full
 * day: header, general call, every scene and every cast call. On screen it is
 * hidden; `index.css` styles it for print.
 */
export function PrintCallSheet({ sheet }: { sheet: CallSheet }) {
  const items = buildTimeline(sheet, 'all')
  const cast = sortedCast(sheet)
  const date = formatDateLong(sheet.date)
  const location = sheet.location.trim()
  const pad = (n: number) => String(n).padStart(2, '0')

  return (
    <div data-testid="print-sheet" aria-hidden="true" className="print-sheet hidden print:block">
      {/* Top box: production, general call, day details */}
      <div className="ps-head">
        <div className="ps-cell">
          <p className="ps-badge">CALL SHEET</p>
          <p className="ps-title">{displayTitle(sheet.title)}</p>
          <p className="ps-logo">
            <img src={`${import.meta.env.BASE_URL}favicon.png`} alt="" width={20} height={20} />
            <span>ROLLCALL</span>
          </p>
        </div>
        <div className="ps-cell ps-center">
          <p className="ps-label">GENERAL CALL</p>
          <p className="ps-gc">{formatTime12(sheet.generalCall)}</p>
        </div>
        <div className="ps-cell ps-right">
          <p className="ps-label">SHOOT DATE</p>
          <p className="ps-mono-strong">{date || 'DATE TBD'}</p>
          <p className="ps-label ps-gap">LOCATION</p>
          <p className="ps-mono-strong">{location || 'LOCATION TBD'}</p>
          <p className="ps-counts">
            <span>{pad(sheet.scenes.length)} SCENES</span>
            <span>{pad(sheet.cast.length)} CAST</span>
          </p>
        </div>
      </div>

      {/* Section 1: shooting schedule */}
      <p className="ps-bar">SHOOTING SCHEDULE — CHRONOLOGICAL</p>
      <table className="ps-table ps-schedule">
        <thead>
          <tr>
            <th className="ps-col-time">TIME</th>
            <th className="ps-col-type">TYPE / SC #</th>
            <th>DESCRIPTION / NOTES</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            if (item.kind === 'general') {
              return (
                <tr key={item.id} className="ps-row ps-row-general">
                  <td className="ps-time">{formatTime12(item.time)}</td>
                  <td>
                    <span className="ps-tag ps-tag-general">GENERAL</span>
                  </td>
                  <td className="ps-desc">GENERAL CALL. All departments report.</td>
                </tr>
              )
            }
            if (item.kind === 'cast') {
              return (
                <tr key={`c-${item.id}`} className="ps-row ps-row-cast">
                  <td className="ps-time">{formatTime12(item.time)}</td>
                  <td>
                    <span className="ps-tag ps-tag-cast">CAST</span>
                  </td>
                  <td className="ps-desc">
                    <strong>{item.member.actor || 'UNNAMED ACTOR'}</strong>
                    {item.member.character ? ` as ${item.member.character}` : ''}
                  </td>
                </tr>
              )
            }
            return (
              <tr key={`s-${item.id}`} className="ps-row">
                <td className="ps-time">{formatTime12(item.time)}</td>
                <td>
                  <span className="ps-tag ps-tag-scene">{item.scene.number ? `SC ${item.scene.number}` : 'SC —'}</span>
                </td>
                <td className="ps-desc">{item.scene.description || '—'}</td>
              </tr>
            )
          })}
        </tbody>
      </table>

      {/* Section 2: cast call summary with a check-in column for the AD */}
      <p className="ps-bar">CAST CALL TIMES</p>
      <table className="ps-table ps-cast">
        <thead>
          <tr>
            <th className="ps-col-time">CALL TIME</th>
            <th>ACTOR</th>
            <th>CHARACTER</th>
            <th className="ps-col-check">STATUS / CHECK-IN</th>
          </tr>
        </thead>
        <tbody>
          {cast.length === 0 ? (
            <tr className="ps-row">
              <td colSpan={4} className="ps-empty">
                NO CAST CALLS
              </td>
            </tr>
          ) : (
            cast.map((c) => (
              <tr key={c.id} className="ps-row">
                <td className="ps-time">{formatTime12(c.time)}</td>
                <td className="ps-actor">{c.actor || '—'}</td>
                <td className="ps-desc">{c.character || '—'}</td>
                <td className="ps-check">{'[   ]'}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      <div className="ps-foot">
        <span>GENERATED WITH ROLLCALL</span>
        <span>{date || 'DATE TBD'}</span>
        <span>CALL TIMES SUBJECT TO CHANGE</span>
      </div>
    </div>
  )
}
