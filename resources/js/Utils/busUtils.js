/**
 * Utility functions for Bus & Route endpoints resolution
 */
export function getRouteEndpoints(route) {
    let origin = route?.origin && route.origin !== 'Asal' ? route.origin : '';
    let destination = route?.destination && route.destination !== 'Tujuan' ? route.destination : '';

    if (!origin || !destination) {
        if (route?.name) {
            const raw = route.name.includes('(') ? route.name.split('(')[1].split(')')[0] : route.name;
            const parts = raw.split(/[-–—⇄]/).map(s => s.trim()).filter(Boolean);
            if (!origin && parts[0]) origin = parts[0];
            if (!destination && parts[1]) destination = parts[1];
        }
    }

    if (!origin || !destination) {
        const code = route?.code || '';
        if (code.startsWith('TMB-01')) { origin = origin || 'Terminal Cibiru'; destination = destination || 'Terminal Elang'; }
        else if (code.startsWith('TMB-02')) { origin = origin || 'Terminal Cicaheum'; destination = destination || 'Cibeureum'; }
        else if (code.startsWith('TMP-04D')) { origin = origin || 'Terminal Leuwipanjang'; destination = destination || 'Dago Atas'; }
        else if (code.startsWith('TMP-02D')) { origin = origin || 'IKEA KBP'; destination = destination || 'Alun-Alun Bandung'; }
        else if (code.startsWith('TMB-05')) { origin = origin || 'Terminal Antapani'; destination = destination || 'Stasiun Hall Bandung'; }
        else { origin = origin || 'Terminal Cicaheum'; destination = destination || 'Terminal Cibeureum'; }
    }

    return { origin, destination };
}
