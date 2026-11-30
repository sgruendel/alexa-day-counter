import { expect } from 'chai';

import { runtimeFiles } from '../../scripts/build-lambda-zip.js';

describe('Lambda zip build', function () {
    it('packages runtime modules, manifests, and JSON data but no dev-only files', function () {
        expect(
            runtimeFiles([
                'index.js',
                'api.js',
                'eslint.config.js',
                'package.json',
                'package-lock.json',
                'jsconfig.json',
                'output.json',
                'stations.json',
                'README.md',
            ]),
        ).to.deep.equal([
            'api.js',
            'index.js',
            'package-lock.json',
            'package.json',
            'stations.json',
        ]);
    });
});
