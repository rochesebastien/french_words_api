process.env.API_SECRET_KEY = 'test-secret';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const app = require('../index');
const spec = require('../public/openapi.json');

const operations = Object.entries(spec.paths).flatMap(([path, methods]) =>
    Object.entries(methods).map(([method, operation]) => ({ path, method, operation })));

test('the documentation lists exactly the routes of the API', () => {
    const routes = Object.entries({ '/words': 'word', '/day': 'day' }).flatMap(([prefix, file]) =>
        require(`../src/routers/${file}`).stack.filter(layer => layer.route).flatMap(({ route }) =>
            [route.path].flat().map(path =>
                `${Object.keys(route.methods)[0]} ${(prefix + path).replace(/\/$/, '').replace(/:(\w+)/g, '{$1}')}`)));
    assert.deepEqual(operations.map(({ path, method }) => `${method} ${path}`).sort(), routes.sort());
});

test('the documented examples work, and the responses have the documented fields', async (t) => {
    const server = app.listen(0);
    t.after(() => server.close());
    const resolve = (schema) => (schema.$ref ? spec.components.schemas[schema.$ref.split('/').pop()] : schema);

    for (const { path, method, operation } of operations) {
        const { parameters = [], requestBody, responses } = operation;
        const url = new URL(path.replace(/{(\w+)}/g, (_, name) => parameters.find(p => p.name === name).example),
            `http://localhost:${server.address().port}`);
        for (const p of parameters) if (p.in === 'query') url.searchParams.set(p.name, p.example);
        const res = await fetch(url, {
            method: method.toUpperCase(),
            headers: { Authorization: jwt.sign({}, 'test-secret'), 'Content-Type': 'application/json' },
            body: requestBody && JSON.stringify(requestBody.content['application/json'].example),
        });
        assert.equal(res.status, 200, path);
        const [[type, { schema }]] = Object.entries(responses[200].content);
        assert.ok(res.headers.get('content-type').startsWith(type), path);
        if (type !== 'application/json') continue;

        let data = await res.json();
        let target = resolve(schema);
        if (target.type === 'array') [data, target] = [data[0], resolve(target.items)];
        if (target.type !== 'object') continue;
        for (const name of target.required) assert.ok(name in data, `${path}: ${name} is missing`);
        for (const name of Object.keys(data)) assert.ok(name in target.properties, `${path}: ${name} is not documented`);
    }
});
