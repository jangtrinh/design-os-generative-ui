/**
 * One React key per id, in order. React leaves stale elements on screen when two siblings
 * share a key, so a repeated id gets a suffix.
 */
export function uniqueKeys(ids, reserved = []) {
    const used = new Set(reserved);
    return ids.map((id) => {
        let key = id;
        for (let n = 1; used.has(key); n++)
            key = `${id}#${n}`;
        used.add(key);
        return key;
    });
}
//# sourceMappingURL=unique-keys.js.map