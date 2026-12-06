import { useState } from "react"

export function AssetsPanel({ uploadFunc, state, suffix }: { uploadFunc: (file: File) => Promise<void>, state?: { assets: { id: string; mime: string }[] }, suffix: string }) {

      const [selected, setSelected] = useState<string[]>([])
    return (
        <div>
            <div className="builder-asset-bar">
                <label>Upload reference media </label>
                <input type="file" accept="image/png,image/jpeg,image/webp,video/mp4" 
                      onChange={event => { void uploadFunc(event.target.files?.[0]!); event.target.value = '' }} />
            </div>
            <div className="builder-gallery">
                {state?.assets.map((asset, index) => {
                const url = `/api/builder/assets/${asset.id}${suffix}`
                return <article key={asset.id}>{asset.mime.startsWith('video') ? <video controls src={url} preload="none" /> : <img src={url} alt="" loading="lazy" decoding="async" />}
                <button aria-pressed={selected.includes(asset.id)} disabled={!selected.includes(asset.id) && selected.length >= 4}
                    onClick={() => setSelected(items => items.includes(asset.id) ? items.filter(id => id !== asset.id) : [...items, asset.id])}>{selected.includes(asset.id) ? 'Remove' : 'Attach'} asset {index + 1}</button></article>
                })}
                {!state?.assets?.length && <h2 className="m-auto w-full flex-1 t-p-sm-sans">Nothing here yet</h2>}
            </div>
            
        </div>
    )
}