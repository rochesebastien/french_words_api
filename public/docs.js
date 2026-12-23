// Draws the documentation from openapi.json: to change a text or add a route, edit that file only.
const MAX_BODY = 3000; // characters displayed: /words holds millions of them

// Text always goes through text nodes, so nothing coming from the API can be read as HTML
function el(tag, attributes = {}, ...children) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(attributes)) {
        if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
        else if (value === true) node.setAttribute(key, '');
        else if (value !== false && value != null) node.setAttribute(key, value);
    }
    node.append(...children.flat().filter(child => child != null && child !== false));
    return node;
}

// "text with `code`" -> nodes
const rich = (text) => text.split('`').map((part, i) => (i % 2 ? el('code', {}, part) : part));
// Short arrays stay on one line
const json = (value) => (typeof value === 'string' ? value : JSON.stringify(value, null, 2)
    .replace(/\[\n[^[\]{}]{1,120}\]/g, (array) => array.replace(/\n\s*/g, ' ')));

const spec = await (await fetch('./openapi.json')).json();
const resolve = (schema) => (schema?.$ref ? spec.components.schemas[schema.$ref.split('/').pop()] : schema);

function typeOf(schema) {
    const { type, items, enum: values, minimum, maximum, default: byDefault } = resolve(schema);
    let text = type === 'array' ? `array of ${typeOf(items)}` : type;
    if (values) text += ` (${values.join(' | ')})`;
    if (minimum !== undefined) text += `, ${minimum} to ${maximum}`;
    if (byDefault !== undefined) text += `, default ${byDefault}`;
    return text;
}

const field = (name, type, required, description) => el('li', {},
    el('code', {}, name),
    el('span', { class: 'type' }, type),
    required && el('span', { class: 'required' }, 'required'),
    el('p', {}, rich(description)));

// The fields of an object, or of the objects of an array
function fieldsOf(schema, isRequest = false) {
    const target = resolve(schema);
    const { properties, required = [] } = target.type === 'array' ? resolve(target.items) : target;
    if (!properties) return null;
    return el('ul', { class: 'fields' }, Object.entries(properties).map(([name, property]) =>
        field(name, typeOf(property), isRequest && required.includes(name), property.description)));
}

function responseOf([status, { description, content }]) {
    const { schema, example } = Object.values(content)[0];
    const ok = status < 400;
    return el('details', { class: 'response', open: ok },
        el('summary', {}, el('span', { class: ok ? 'status ok' : 'status' }, status), rich(description)),
        ok && fieldsOf(schema),
        el('pre', {}, json(example)));
}

function tryIt(method, path, operation) {
    const { parameters = [], requestBody, security } = operation;
    const inputs = parameters.map(({ name, in: place, required, example, schema }) => {
        const input = schema.type === 'boolean' ? el('input', { type: 'checkbox', checked: example })
            : schema.type === 'integer' ? el('input', { type: 'number', value: example, required, min: schema.minimum, max: schema.maximum })
            : el('input', { type: 'text', value: example, required, spellcheck: 'false' });
        return { name, place, input, value: () => (schema.type === 'boolean' ? String(input.checked) : input.value) };
    });
    const body = requestBody && el('textarea', { spellcheck: 'false' });
    if (body) body.value = json(requestBody.content['application/json'].example);
    const token = security && el('input', { type: 'password', autocomplete: 'off', placeholder: 'eyJhbGciOi...' });

    function request() {
        const url = new URL(path.replace(/{(\w+)}/g, (_, name) =>
            encodeURIComponent(inputs.find(input => input.name === name).value())), location.origin);
        for (const { name, place, value } of inputs) {
            if (place === 'query' && value()) url.searchParams.set(name, value());
        }
        const headers = {};
        if (body) headers['Content-Type'] = 'application/json';
        if (token?.value) headers.Authorization = `Bearer ${token.value.trim()}`;
        return { url: url.href, options: { method, headers, body: body?.value } };
    }

    function curl() {
        const { url, options } = request();
        const quote = (text) => `'${text.replaceAll("'", "'\\''")}'`;
        // The token stays out of the command: it gets copied, pasted and shared
        const headers = Object.entries(options.headers)
            .map(([key, value]) => ` \\\n  -H ${quote(`${key}: ${key === 'Authorization' ? 'Bearer <token>' : value}`)}`);
        return `curl${method === 'GET' ? '' : ` -X ${method}`} --compressed ${quote(url)}${headers.join('')}`
            + (options.body ? ` \\\n  -d ${quote(options.body)}` : '');
    }

    const command = el('pre', {}, curl());
    const output = el('div', { role: 'status' });
    const send = el('button', { type: 'submit' }, 'Send');
    const copy = el('button', { type: 'button', onclick: async () => {
        const done = await navigator.clipboard.writeText(curl()).then(() => 'Copied!', () => 'Copy failed');
        copy.textContent = done;
        setTimeout(() => { copy.textContent = 'Copy as cURL'; }, 2000);
    } }, 'Copy as cURL');

    async function submit(event) {
        event.preventDefault();
        send.disabled = true;
        const start = performance.now();
        try {
            const { url, options } = request();
            const response = await fetch(url, options);
            const text = await response.text();
            const time = Math.round(performance.now() - start);
            let shown = text;
            try { shown = json(JSON.parse(text)); } catch { /* plain text */ }
            const cut = shown.length > MAX_BODY;
            output.replaceChildren(
                el('p', {}, el('span', { class: response.ok ? 'status ok' : 'status' }, `${response.status}`), `in ${time} ms`,
                    cut && `, first ${MAX_BODY} characters out of ${shown.length.toLocaleString('en')}`),
                el('pre', { tabindex: '0', 'aria-label': 'Response' }, cut ? `${shown.slice(0, MAX_BODY)}…` : shown));
        } catch {
            output.replaceChildren(el('p', {}, el('span', { class: 'status' }, 'Error'), 'The API cannot be reached.'));
        } finally {
            send.disabled = false;
        }
    }

    return el('form', { onsubmit: submit, oninput: () => { command.textContent = curl(); } },
        inputs.map(({ name, input }) => el('label', {}, name, input)),
        token && el('label', {}, 'Token', token),
        body && el('label', {}, 'Body', body),
        command,
        el('div', { class: 'buttons' }, send, copy),
        output);
}

function endpoint(path, method, operation) {
    const { operationId, summary, description, parameters, requestBody, responses, security } = operation;
    const verb = method.toUpperCase();
    return el('details', { class: 'request', id: operationId },
        el('summary', {},
            el('span', { class: `type_req ${method}` }, verb),
            el('span', { class: 'url' }, path.replace(/{(\w+)}/g, ':$1')),
            el('span', { class: 'desc_req' }, summary),
            security && el('span', { title: 'Token required', role: 'img', 'aria-label': 'Token required' }, '🔒')),
        el('div', { class: 'details' },
            description.split('\n\n').map(text => el('p', {}, rich(text))),
            security && el('p', {}, '🔒 Send your token in the header ', el('code', {}, 'Authorization: Bearer <token>'), '. ',
                spec.components.securitySchemes.token.description),
            parameters && [el('h3', {}, 'Parameters'), el('ul', { class: 'fields' }, parameters.map(({ name, in: place, schema, required, description }) =>
                field(name, `${place}, ${typeOf(schema)}`, required, description)))],
            requestBody && [el('h3', {}, 'Body'), fieldsOf(requestBody.content['application/json'].schema, true)],
            el('h3', {}, 'Responses'),
            Object.entries(responses).map(responseOf),
            el('h3', {}, 'Try it'),
            tryIt(verb, path, operation)));
}

const operations = Object.entries(spec.paths).flatMap(([path, methods]) =>
    Object.entries(methods).map(([method, operation]) => ({ path, method, operation })));

document.getElementById('docs').replaceChildren(...spec.tags.flatMap(({ name, description }) => [
    el('h2', {}, name),
    el('p', { class: 'group_desc' }, description),
    ...operations.filter(({ operation }) => operation.tags.includes(name))
        .map(({ path, method, operation }) => endpoint(path, method, operation)),
]));

// Each endpoint has its own link: /#wordExists opens the card
function openFromHash() {
    const card = document.getElementById(location.hash.slice(1));
    if (card?.matches('.request')) {
        card.open = true;
        card.scrollIntoView();
    }
}
addEventListener('hashchange', openFromHash);
openFromHash();
document.getElementById('docs').addEventListener('click', (event) => {
    const card = event.target.closest('.request > summary')?.parentElement;
    if (card) history.replaceState(null, '', card.open ? location.pathname : `#${card.id}`);
});
