// What every script of the popup uses to reach popup.html.

// the element with the id, which popup.html has
export const getElement = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

export const setText = (id: string, text: string) => {
    getElement(id).textContent = text;
};
