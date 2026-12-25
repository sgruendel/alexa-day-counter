import { expect } from 'chai';

import { runtimeFiles } from '../../scripts/build-lambda-zip.js';

describe('Lambda zip build', function () {
    it('packages only runtime modules and package manifests', function () {
        expect(
            runtimeFiles([
                'index.js',
                'api.js',
                'eslint.config.js',
                'package.json',
                'package-lock.json',
                'jsconfig.json',
                'output.json',
                'event.json',
                '.env',
                'README.md',
            ]),
        ).to.deep.equal([
            'api.js',
            'index.js',
            'package-lock.json',
            'package.json',
        ]);
    });
});
