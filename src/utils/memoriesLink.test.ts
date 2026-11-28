import test from 'node:test';
import assert from 'node:assert/strict';
import { isValidGoogleDriveFolderUrl } from './memoriesLink';

test('accepts valid HTTPS Google Drive folder URLs', () => {
  assert.equal(
    isValidGoogleDriveFolderUrl('https://drive.google.com/drive/folders/1AbCdEfGhIjKlMnOpQrStUvWxYz012345'),
    true
  );
  assert.equal(
    isValidGoogleDriveFolderUrl('https://drive.google.com/drive/folders/1AbCdEfGhIjKlMnOp?usp=sharing'),
    true
  );
  assert.equal(
    isValidGoogleDriveFolderUrl('https://drive.google.com/drive/u/0/folders/1AbCdEfGhIjKlMnOp/'),
    true
  );
});

test('rejects placeholder, empty, malformed, non-HTTPS, and non-Drive folder URLs', () => {
  assert.equal(isValidGoogleDriveFolderUrl(''), false);
  assert.equal(isValidGoogleDriveFolderUrl('   '), false);
  assert.equal(isValidGoogleDriveFolderUrl(undefined), false);
  assert.equal(
    isValidGoogleDriveFolderUrl('https://drive.google.com/drive/folders/REPLACE_WITH_UTKARSH_MEMORIES_FOLDER_ID'),
    false
  );
  assert.equal(
    isValidGoogleDriveFolderUrl('https://drive.google.com/drive/folders/YOUR_FOLDER_ID'),
    false
  );
  assert.equal(
    isValidGoogleDriveFolderUrl('http://drive.google.com/drive/folders/1AbCdEfGhIjKlMnOp'),
    false
  );
  assert.equal(isValidGoogleDriveFolderUrl('javascript:alert(1)'), false);
  assert.equal(
    isValidGoogleDriveFolderUrl('https://example.com/drive/folders/1AbCdEfGhIjKlMnOp'),
    false
  );
  assert.equal(
    isValidGoogleDriveFolderUrl('https://drive.google.com/file/d/1AbCdEfGhIjKlMnOp/view'),
    false
  );
  assert.equal(isValidGoogleDriveFolderUrl('https://drive.google.com/drive/folders/short'), false);
});
