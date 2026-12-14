import { cdnImageUrl } from "@/lib/cdn";

export function SocialDynamicsGrid({ id }: { id?: string }) {
    return (
        <>
        <style>{`
        .masonry-grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
            grid-auto-rows: 200px;
            gap: 16px;
        }
        .masonry-item-large {
            grid-row: span 2;
            grid-column: span 2;
        }
        @media (max-width: 768px) {
            .masonry-item-large {
                grid-row: span 1;
                grid-column: span 1;
            }
        }
      `}
    </style>
        <section id={id} className="mx-auto flex h-full w-full max-w-[1440px] scroll-mt-[var(--Header-h,78px)] flex-col text-white">
            <div className="ui-grid grid-cols-1 lg:grid-cols-3 gap-y-fluid-[32,40] py-fluid-[76,106] h-full font-normal">
                <div className="mb-16 font-normal col-span-full">
                    <h2 className="t-h3-sans font-normal">decisions happen together.</h2>
                    <p className="t-p-sans max-w-xl font-normal">bring your community into the heart of the experience with high-fidelity interaction tools.</p>
                </div>
                <div className="relative group h-full overflow-hidden rounded-xl border border-surface-variant font-normal">
                    <img alt="People cheering at TV" className="object-cover w-full h-full brightness-70 group-hover:brightness-100 transition-all duration-240 z-0" src={cdnImageUrl('group_friends.png')} />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/10 to-transparent pointer-events-none z-0"></div>
                    <div className="absolute p-sms bottom-0 left-0 flex flex-col gap-10 z-10 font-normal">
                        <h3 className="t-h3-sans">the water-cooler moment</h3>
                        <p className="t-p-sm-sans">create shared experiences that live beyond the screen. every reaction is synchronized globally.</p>
                    </div>
                </div>
                {/* <div className="relative group overflow-hidden rounded p-10 border border-surface-variant font-normal">
                    <img alt="Social gathering" className="absolute inset-0 w-full h-full object-cover group-hover:opacity-80 transition-opacity duration-300 z-0" src={cdnImageUrl('group_friends.png')} />
                    <div className="absolute inset-0 bg-gradient-to-b from-background/40 via-background/60 to-background z-0 pointer-events-none"></div>
                    <div className="absolute inset-0 p-6 flex flex-col gap-10 justify-end z-10 font-normal">
                            <h4 className="t-p-lg-sans">live audiences</h4>
                            <p>engage millions in real-time.</p>
                    </div>
                </div> */}
                <div className="relative group h-full overflow-hidden rounded border border-surface-variant font-normal">
                    <img alt="Diverse group watching" className="object-cover w-full h-full brightness-70 group-hover:brightness-100 transition-all duration-240 z-0" src={cdnImageUrl('group_game.png')} />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/10 to-transparent pointer-events-none z-0"></div>
                    <div className="absolute p-sms bottom-0 left-0 flex flex-col gap-10 z-10 font-normal">
                        <h4 className="t-h3-sans">every vote is counted</h4>
                        <p className="t-p-sm-sans">the story branch with the most votes wins.</p>
                    </div>
                </div>
                <div className="bg-surface-container-high h-full p-20 flex flex-col gap-10 justify-end rounded border border-surface-variant font-normal">
                    <div className="flex gap-[2px] font-normal">
                        <span className="size-6 rounded bg-primary"></span>
                        <span className="size-6 rounded bg-primary"></span>
                        <span className="size-6 rounded bg-white"></span>
                    </div>
                    <h3 className="t-p-lg-sans">high content density</h3>
                    <p className="t-p-sm-sans">
                        multiple interaction points, live dashboards, and expressive social layers designed for the next generation of social media.
                    </p>
                </div>
                {/* <div className="bg-primary/5 p-6 rounded border border-primary/20 flex flex-col items-center justify-center text-center font-normal">
                    <div className="text-[32px] font-stat-lg text-primary mb-1 font-normal">99.9%</div>
                    <div className="text-[11px] font-label-caps text-on-surface-variant font-normal">interaction uptime</div>
                </div> */}
            </div>
        </section>
        </>
    )
}