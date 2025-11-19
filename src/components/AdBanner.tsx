import React, { useEffect } from 'react';

interface AdBannerProps {
    slotId: string;
    format?: 'auto' | 'fluid' | 'rectangle';
    className?: string;
}

export const AdBanner: React.FC<AdBannerProps> = ({ slotId, format = 'auto', className = '' }) => {
    useEffect(() => {
        try {
            // @ts-ignore
            (window.adsbygoogle = window.adsbygoogle || []).push({});
        } catch (e) {
            console.error("AdSense error", e);
        }
    }, []);

    return (
        <div className={`ad-container ${className} my-4 flex justify-center overflow-hidden rounded-lg bg-slate-800/30 border border-slate-700/30`}>
            <ins className="adsbygoogle"
                style={{ display: 'block', width: '100%' }}
                data-ad-client="ca-pub-PLACEHOLDER_CLIENT_ID" // TODO: Replace with your AdSense Client ID
                data-ad-slot={slotId}
                data-ad-format={format}
                data-full-width-responsive="true"></ins>
            <div className="text-[10px] text-slate-600 text-center w-full absolute bottom-0 pointer-events-none">Advertisement</div>
        </div>
    );
};
