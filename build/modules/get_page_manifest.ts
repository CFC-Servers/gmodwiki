// Finds all individual pages for the website
import * as cheerio from "cheerio"
import type { Element } from "domhandler"
import type ApiInterface from "./api_interface.js"

interface PagelistResponse {
    address: string;
    updateCount: number;
    viewCount: number;
}

export const minimumPageCount = 5000

function isPageListEntry(value: unknown): value is PagelistResponse {
    if (typeof value !== "object" || value === null) return false
    return "address" in value && typeof value.address === "string"
}

export function parsePageList(value: unknown): PagelistResponse[] {
    if (!Array.isArray(value) || !value.every(isPageListEntry)) {
        throw new Error("The upstream page list is malformed")
    }

    if (value.length < minimumPageCount) {
        throw new Error(`The upstream page list has ${value.length} pages, expected at least ${minimumPageCount}`)
    }

    return value
}

export async function getPageList(api: ApiInterface): Promise<PagelistResponse[]> {
    return parsePageList(await api.getJSON("/gmod/~pagelist"))
}

export async function getAllPageLinks(api: ApiInterface): Promise<string[]> {
    const pageList = await getPageList(api)
    return pageList.map((page) => page.address)
}


interface PagePreviewResponse {
    status: string;
    html: string;
    title?: string;
}
export type WikiCategory = "Global" | "classfunc" | "libraryfunc" | "hook" | "panelfunc" | "enum" | "struct"

export async function getAllPagesForCategory(api: ApiInterface, category: WikiCategory, filter?: string): Promise<string[]> {
    const filterParam = filter ? `filter=${filter}`: ""
    const element = `<pagelist category="${category}" ${filterParam}></pagelist>`
    const body = { text: element, realm: "gmod" }

    const response: PagePreviewResponse = await api.postJSON("/api/page/preview", body)
    const { html } = response

    const $ = cheerio.load(html)
    const hrefs: string[] = []

    $("a[href]").each((_: number, elem: Element) => {
        const href = $(elem).attr("href")
        if (href) {
            hrefs.push(href)
        }
    })

    return hrefs
}
