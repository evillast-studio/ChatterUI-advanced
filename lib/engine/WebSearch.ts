import { Logger } from '@lib/state/Logger'

/** Claves MMKV compartidas entre ModelSettings (UI) y LocalInference (lógica). */
export const WEB_SEARCH_API_KEY = 'websearch-brave-api-key'
export const WEB_SEARCH_MAX_RESULTS_KEY = 'websearch-max-results'
export const WEB_SEARCH_DEFAULT_MAX_RESULTS = 3

export type WebSearchResult = {
    title: string
    url: string
    description: string
}

/**
 * Cliente mínimo para la API de Brave Search.
 * Requiere una API key gratuita (hasta 2000 queries/mes en el plan gratis).
 * https://api.search.brave.com/
 */
export const braveSearch = async (
    query: string,
    apiKey: string,
    maxResults: number = 3
): Promise<WebSearchResult[]> => {
    if (!apiKey) {
        Logger.warn('[WebSearch] No hay API key de Brave Search configurada')
        return []
    }

    try {
        const url = `https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(query)}&count=${Math.min(maxResults, 20)}`
        const response = await fetch(url, {
            headers: {
                Accept: 'application/json',
                'X-Subscription-Token': apiKey,
            },
        })

        if (response.status !== 200) {
            Logger.error(`[WebSearch] Brave Search devolvió ${response.status}`)
            return []
        }

        const data = await response.json()
        const webResults = data?.web?.results ?? []

        return webResults.slice(0, maxResults).map((item: any) => ({
            title: item.title ?? '',
            url: item.url ?? '',
            description: item.description ?? '',
        }))
    } catch (e) {
        Logger.error(`[WebSearch] Error al buscar: ${e}`)
        return []
    }
}

/** Formatea los resultados de búsqueda como texto plano para inyectar al modelo. */
export const formatSearchResultsForModel = (query: string, results: WebSearchResult[]): string => {
    if (results.length === 0) {
        return `[Resultados de búsqueda para "${query}": no se encontraron resultados]`
    }
    const formatted = results
        .map((r, i) => `${i + 1}. ${r.title}\n${r.description}\n(Fuente: ${r.url})`)
        .join('\n\n')
    return `[Resultados de búsqueda para "${query}":\n\n${formatted}\n\nUsa esta información para responder de forma clara y organizada, citando las fuentes relevantes.]`
}

/** Formatea los resultados crudos para mostrar al usuario (botón "Ver información cruda"). */
export const formatSearchResultsRaw = (query: string, results: WebSearchResult[]): string => {
    if (results.length === 0) {
        return `Búsqueda: "${query}"\n\nNo se encontraron resultados.`
    }
    return (
        `Búsqueda: "${query}"\n\n` +
        results.map((r, i) => `${i + 1}. ${r.title}\n${r.url}\n${r.description}`).join('\n\n')
    )
}

/** Detecta el patrón [BUSCAR: consulta] en el texto generado por el modelo. */
export const extractSearchQuery = (text: string): string | null => {
    const match = text.match(/\[BUSCAR:\s*([^\]]+)\]/i)
    return match ? match[1].trim() : null
}

/** El bloque de instrucción que se antepone al system prompt cuando Web Search está activo. */
export const buildWebSearchSystemPrefix = (): string => {
    return (
        'Si la pregunta del usuario requiere información actual, reciente o que no conoces con certeza, ' +
        'responde ÚNICAMENTE con el texto exacto: [BUSCAR: tu consulta de búsqueda aquí] y nada más. ' +
        'No respondas nada adicional en ese mensaje. Espera a recibir los resultados de búsqueda antes de dar tu respuesta final.\n\n'
    )
}
