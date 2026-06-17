const fs = require('fs');
const path = require('path');
const he = require('he');
const imageSize = require('image-size');
const crypto = require('crypto');
const axios = require('axios');
const logic = require('./logic.js');
const config = require('./configLoader.js');
const l10n = require('./assets/l10n.json');
const supportedLanguages = require(`${require.main.path}/${config.folders.assets}/languageCatcher.js`);
let session = {
  name: 'main-session',
  language: 'en',
  status: ''
}
module.exports = {
  // load favicon.ico file
  favicon: (request, response, next) => {
    try {
      const icon = fs.readFileSync(`${require.main.path}/favicon.ico`);
      response.set('Content-Type', 'image/x-icon');
      response.end(icon);
    }
    catch (error) {
      handleError(error, response);
    }
  },
  // renders dashboard
  dashboard: async (request, response, next) => {
    try {
      manageSession(null, {
        language: request.query?.language,
        name: request.query?.session
      });
      const html = fs.readFileSync(`${require.main.path}/${config.folders.assets}/templates/dashboard.html`, 'utf-8');
      const labels = await getLangLabels();
      const languageFiles = logic.getFileList(`${config.folders.libraries}/h5p-editor-php-library/language`);
      const languages = {};
      for (let item of languageFiles) {
        const key = item.match(/language\/(.*?)\.js/)?.[1];
        languages[key] = supportedLanguages[key];
      }
      let input = {
        assets: config.folders.assets,
        api: config.api,
        status: session.status,
        language: session.language,
        languages: JSON.stringify(languages)
      }
      input = {...input, ...labels};
      response.set('Content-Type', 'text/html');
      response.end(logic.fromTemplate(html, input));
      session.status = '';
    }
    catch (error) {
      handleError(error, response);
    }
  },
  // lists runnable libraries
  contentTypes: async (request, response, next) => {
    try {
      const registry = await logic.getRegistry();
      const libraryDirs = await logic.parseLibraryFolders();
      if (!registry.runnable) {
        registry.runnable = {};
        const list = [];
        for (let item in registry.regular) {
          if (registry.regular[item].runnable && libraryDirs[registry.regular[item].id]) {
            list.push(item);
          }
        }
        list.sort((a, b) => {
          const first = a.toLowerCase();
          const second = b.toLowerCase();
          if (first < second) {
            return -1;
          }
          if (first > second) {
            return 1;
          }
          return 0;
        });
        for (let item of list) {
          registry.runnable[item] = registry.regular[item];
        }
      }
      response.set('Content-Type', 'application/json');
      response.end(JSON.stringify(registry.runnable));
    }
    catch (error) {
      handleError(error, response);
    }
  },
  // updates session file used for resume functionality
  setUserData: (request, response, next) => {
    try {
      manageSession(request.params.folder, {
        language: request.query?.language,
        name: request.query?.session
      });
      if (session.name == 'null') {
        response.set('Content-Type', 'application/json');
        response.end(JSON.stringify({success: true}));
        return;
      }
      const dataFile = `content/${request.params.folder}/sessions/${session.name}.json`;
      const data = getSession(request.params.folder);
      data.resume[request.params.id] = data.resume[request.params.id] || {};
      data.resume[request.params.id][request.params.type] = request.body.data;
      fs.writeFileSync(dataFile, JSON.stringify(data));
      response.set('Content-Type', 'application/json');
      response.end(JSON.stringify({success: true}));
    }
    catch (error) {
      handleError(error, response);
    }
  },
  // deletes the session file used for resume functionality
  resetUserData: (request, response, next) => {
    try {
      const dataFile = `content/${request.params.folder}/sessions/${session.name}.json`;
      response.set('Content-Type', 'application/json');
      if (fs.existsSync(dataFile)) {
        fs.unlinkSync(dataFile);
        response.end(JSON.stringify({success: true}));
      }
      else {
        response.end(JSON.stringify({success: true, message: 'no_file'}));
      }
    }
    catch (error) {
      handleError(error, response);
    }
  },
  // retrieves session data for resume functionality
  getUserData: (request, response, next) => {
    try {
      manageSession(request.params.folder, {
        language: request.query?.language,
        name: request.query?.session
      });
      const data = getSession(request.params.folder);
      response.set('Content-Type', 'application/json');
      response.end(JSON.stringify(data?.[0] || {}));
    }
    catch (error) {
      handleError(error, response);
    }
  },
  // import zipped archive of content type
  import: (request, response, next) => {
    try {
      request.params.folder = request.params.folder.replaceAll(/[^a-zA-Z0-9 -]/g, '');
      request.params.folder = request.params.folder.replaceAll(' ', '-');
      const path = logic.import(request.params.folder, request.file.path);
      fs.rmSync(request.file.path);
      response.set('Content-Type', 'application/json');
      response.end(JSON.stringify({path}));
    }
    catch (error) {
      handleError(error, response);
    }
  },
  // download zipped archive of content type
  export: async (request, response, next) => {
    try {
      const file = await logic.export(request.params.library, request.params.folder);
      response.download(file);
    }
    catch (error) {
      handleError(error, response);
    }
  },
  // create empty content type
  create: async (request, response, next) => {
    try {
      request.params.folder = request.params.folder.replaceAll(/[^a-zA-Z0-9 -]/g, '');
      request.params.folder = request.params.folder.replaceAll(' ', '-');
      const target = `content/${request.params.folder}`;
      if (fs.existsSync(target)) {
        response.set('Content-Type', 'application/json');
        response.end(JSON.stringify({
          error: `"${target}" folder already exists`
        }));
        return;
      }
      fs.mkdirSync(target);
      logic.generateInfo(request.params.folder, request.params.type);
      fs.writeFileSync(`${target}/content.json`, JSON.stringify({}));
      response.set('Content-Type', 'application/json');
      response.end(JSON.stringify({
        result: request.params.folder
      }));
    }
    catch (error) {
      handleError(error, response);
    }
  },
  // deletes a content folder
  remove: (request, response, next) => {
    try {
      fs.rmSync(`content/${request.params.folder}`, { recursive: true, force: true });
      response.set('Content-Type', 'application/json');
      response.end(JSON.stringify({result: `removed "content/${request.params.folder}"`}));
    }
    catch (error) {
      handleError(error, response);
    }
  },
  // lists content folders
  projects: async (request, response, next) => {
    try {
      const registry = await logic.getRegistry();
      const limit = parseInt(request.query.limit) || 10;
      const page = parseInt(request.query.page) || 0;
      const start = page * limit;
      const end = start + limit;
      const libraryDirs = await logic.parseLibraryFolders();
      const output = {
        list: [],
        total: 0
      }
      const dirs = fs.readdirSync('content');
      const list = [];
      for (let item of dirs) {
        if (!fs.existsSync(`content/${item}/h5p.json`)) {
          continue;
        }
        const info = JSON.parse(fs.readFileSync(`content/${item}/h5p.json`, 'utf-8'));
        if (!registry.reversed[info.mainLibrary]) {
          continue;
        }
        list.push({
          id: info.mainLibrary,
          title: info.title,
          folder: item
        });
      }
      list.sort((a, b) => {
        const first = a.title.toLowerCase();
        const second = b.title.toLowerCase();
        if (first < second) {
          return -1;
        }
        if (first > second) {
          return 1;
        }
        return 0;
      });
      output.total = list.length;
      for (let i = start; i < Math.min(end, list.length); i++) {
        let entry = registry.reversed?.[list[i].id];
        const library = entry.shortName;
        entry = (await logic.computeDependencies(library, 'view', null, libraryDirs[registry.regular[library].id]))[library];
        let icon = '/assets/icon.svg';
        if (entry.version) {
          const libraryFolder = `${config.folders.libraries}/${libraryDirs[list[i].id]}`;
          const iconFile = `${libraryFolder}/icon.svg`;
          if (fs.existsSync(libraryFolder)) {
            if (fs.existsSync(iconFile)) {
              icon = iconFile;
            }
            else {
              const files = fs.readdirSync(libraryFolder);
              for (let item of files) {
                if (item.split('.')?.[1] == 'svg') {
                  icon = `${libraryFolder}/${item}`;
                  break;
                }
              }
            }
          }
        }
        list[i].library = library;
        list[i].icon = icon;
        output.list.push(list[i]);
      }
      response.set('Content-Type', 'application/json');
      response.end(JSON.stringify(output));
    }
    catch (error) {
      handleError(error, response);
    }
  },
  // renders view & edit modes on the same page
  splitView: async (request, response, next) => {
    try {
      const splitView_html = fs.readFileSync(`${require.main.path}/${config.folders.assets}/templates/splitView.html`, 'utf-8');
      const labels = await getLangLabels();
      let input = {
        assets: config.folders.assets,
        viewFrameSRC: `/view/${request.params.library}/${request.params.folder}?simple=1`,
        editFrameSRC: `/edit/${request.params.library}/${request.params.folder}?simple=1`
      }
      input = {...input, ...labels};
      response.set('Content-Type', 'text/html');
      response.end(logic.fromTemplate(splitView_html, input));
    }
    catch (error) {
     handleError(error, response);
    }
  },
  // editor file upload
  uploadFile: (request, response, next) => {
    try {
      const form = JSON.parse(request.body.field);
      const targetFolder = `content/${request.params.folder}/${form.type}s`;
      if (!fs.existsSync(targetFolder)) {
        fs.mkdirSync(targetFolder);
      }

      const ext =
        (request.file.originalname.split('.')?.pop() || '').toLowerCase();

      const valid =
        validateFileForUpload(form.type, request.file.mimetype, ext);

      if (valid !== 'OK') {
        throw new Error(valid);
      }

      const path = `${form.type}s/${request.file.filename}.${ext}`;
      const targetFile = `${targetFolder}/${request.file.filename}.${ext}`;
      fs.renameSync(`${request.file.path}`, targetFile);
      const output = {
        mime: request.file.mimetype,
        path
      }
      if (form.type == 'image') {
        const info = imageSize(targetFile);
        if (info.width && info.height) {
          output.width = info.width;
          output.height = info.height;
        }
      }
      response.set('Content-Type', 'application/json');
      response.end(JSON.stringify(output));
    }
    catch (error) {
      handleError(error, response);
    }
  },
  // download a Bilibili video and save it as a local video file in the content folder
  bilibiliDownload: async (request, response, next) => {
    const log = (msg) => console.log(`[bilibiliDownload] ${msg}`);
    const bail = (status, message) => {
      log(message);
      response.status(status);
      response.set('Content-Type', 'application/json');
      response.end(JSON.stringify({ error: message }));
    };

    // Bilibili is a mainland-China service; going through the developer's proxy
    // (set in the shell as https_proxy to bypass the GFW) is unnecessary and
    // actively breaks downloads when the proxy is offline. Force direct
    // connections for the duration of this handler. We snapshot the env so
    // concurrent `h5p install/setup` work that might happen on the same event
    // loop tick isn't affected, and restore in `finally`.
    const origHttpsProxy = process.env.https_proxy;
    const origHttpProxy = process.env.http_proxy;
    delete process.env.https_proxy;
    delete process.env.http_proxy;

    try {
      const body = request.body || {};
      const url = (body.url || '').toString().trim();
      const folder = request.params.folder;

      if (!url) return bail(400, 'Missing "url"');
      if (!/^https?:\/\//i.test(url)) return bail(400, 'Invalid URL');
      if (/b23\.tv\//i.test(url)) return bail(400, 'b23.tv short URLs are not supported; please paste the full bilibili.com URL');
      if (/bilibili\.com\/bangumi\//i.test(url)) return bail(400, 'Bangumi / 番剧 URLs are not supported');

      const bvMatch = url.match(/\b(BV[0-9A-Za-z]{10})\b/);
      const avMatch = url.match(/\bav(\d{1,12})\b/i);
      const bvid = bvMatch ? bvMatch[1] : null;
      const aid = avMatch ? avMatch[1] : null;
      if (!bvid && !aid) {
        return bail(400, 'No Bilibili video id (BV or av) found in URL');
      }

      // Step 1a: cookie warmup — visit www.bilibili.com to harvest buvid3 / b_nut.
      // B站 requires these for /x/player/wbi/* endpoints (otherwise returns -400).
      let cookieStr = '';
      try {
        const warm = await axios.get('https://www.bilibili.com', {
          timeout: 8000,
          maxRedirects: 3,
          headers: {
            'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
          }
        });
        cookieStr = (warm.headers['set-cookie'] || [])
          .map((c) => c.split(';')[0])
          .join('; ');
      }
      catch (e) {
        log(`Cookie warmup failed (continuing anyway): ${e.message}`);
      }

      const baseHeaders = {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Referer': 'https://www.bilibili.com',
        'Cookie': cookieStr
      };

      // Step 1b: get cid + title + duration via /x/web-interface/view (no WBI sign needed,
      // returns full video metadata in one call).
      const viewParams = bvid ? { bvid } : { aid };
      const viewResp = await axios.get('https://api.bilibili.com/x/web-interface/view', {
        params: viewParams,
        timeout: 10000,
        headers: baseHeaders
      });
      if (viewResp.data?.code !== 0) {
        return bail(502, `Bilibili view API error: code=${viewResp.data?.code} message=${viewResp.data?.message}`);
      }
      const viewData = viewResp.data.data;
      const title = viewData && viewData.title;
      const duration = viewData && viewData.duration;
      // For single-part videos cid is at data.cid; for multi-part it's at data.pages[0].cid
      const cid = (viewData && viewData.cid) || (viewData && viewData.pages && viewData.pages[0] && viewData.pages[0].cid);
      if (!cid) {
        return bail(404, 'No cid returned; video may be unavailable, login-required, or region-locked');
      }

      // Step 2: get stream URL via /x/player/wbi/playurl (WBI-signed)
      // qn=32 → 480P (anonymous ceiling); fnval=1 → MP4; platform=html5 avoids TV/app auth
      const playUrlParams = Object.assign(
        bvid ? { bvid } : { aid },
        { cid, qn: 32, fnval: 1, fnver: 0, fourk: 0, platform: 'html5', high_quality: 0 }
      );
      const signedPlayUrlParams = await biliWbiSign(playUrlParams);
      const playUrlResp = await axios.get('https://api.bilibili.com/x/player/wbi/playurl', {
        params: signedPlayUrlParams,
        timeout: 10000,
        headers: baseHeaders
      });
      if (playUrlResp.data?.code !== 0) {
        const rid = playUrlResp.headers['x-rid-result'];
        return bail(502, `Bilibili playurl API error: code=${playUrlResp.data?.code} message=${playUrlResp.data?.message} (x-rid-result=${rid})`);
      }
      const playData = playUrlResp.data.data;
      const streamUrl = (playData && playData.durl && playData.durl[0] && playData.durl[0].url)
        || (playData && playData.dash && playData.dash.video && playData.dash.video[0] && playData.dash.video[0].baseUrl)
        || (playData && playData.durl && playData.durl[0] && playData.durl[0].backup_url && playData.durl[0].backup_url[0]);
      if (!streamUrl) {
        return bail(404, 'No stream URL in playurl response; video may be premium-only or login-required');
      }

      // Step 3: download stream to disk
      const targetFolder = `content/${folder}/videos`;
      if (!fs.existsSync(targetFolder)) {
        fs.mkdirSync(targetFolder, { recursive: true });
      }
      const filename = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}.mp4`;
      const targetFile = `${targetFolder}/${filename}`;

      const validation = validateFileForUpload('video', 'video/mp4', 'mp4');
      if (validation !== 'OK') {
        return bail(500, `Refusing to save: ${validation}`);
      }

      let downloaded = 0;
      const writer = fs.createWriteStream(targetFile);
      try {
        const streamResp = await axios.get(streamUrl, {
          responseType: 'stream',
          timeout: 30000,
          maxRedirects: 5,
          headers: {
            'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Referer': 'https://www.bilibili.com',
            'Cookie': cookieStr
          }
        });
        await new Promise((resolve, reject) => {
          streamResp.data.on('data', (chunk) => { downloaded += chunk.length; });
          streamResp.data.on('error', reject);
          writer.on('error', reject);
          writer.on('finish', resolve);
          streamResp.data.pipe(writer);
        });
      }
      catch (e) {
        try { writer.destroy(); } catch (_) {}
        if (fs.existsSync(targetFile)) {
          try { fs.unlinkSync(targetFile); } catch (_) {}
        }
        return bail(502, `Stream download failed: ${e.message}`);
      }

      log(`Downloaded ${downloaded} bytes for ${bvid || `av${aid}`} (${title || 'untitled'})`);

      const output = {
        mime: 'video/mp4',
        path: `videos/${filename}`,
        size: downloaded,
        metadata: {
          provider: 'Bilibili',
          bvid: bvid || null,
          aid: aid || null,
          title: title || null,
          duration: duration || null
        }
      };
      response.set('Content-Type', 'application/json');
      response.end(JSON.stringify(output));
    }
    catch (error) {
      handleError(error, response);
    }
    finally {
      if (origHttpsProxy !== undefined) process.env.https_proxy = origHttpsProxy;
      if (origHttpProxy !== undefined) process.env.http_proxy = origHttpProxy;
    }
  },
  // updates content.json file with data from content type editor form
  saveContent: (request, response, next) => {
    try {
      const input = JSON.parse(request.body.parameters);
      const currentParams = fs.readFileSync(`content/${request.params.folder}/content.json`, 'utf-8');
      const newParams = JSON.stringify(input.params);
      fs.writeFileSync(`content/${request.params.folder}/content.json`, newParams);
      const infoFile = `content/${request.params.folder}/h5p.json`;
      let info = JSON.parse(fs.readFileSync(infoFile, 'utf-8'));
      info = {...info, ...input.metadata};
      if (info.authors && !info.authors.length) {
        delete info.authors;
      }
      if (info.changes && !info.changes.length) {
        delete info.changes;
      }
      fs.writeFileSync(infoFile, JSON.stringify(info));
      const contentFiles = parseContentFiles([input.params]);
      const list = [];
      for (let item in contentFiles) {
        const parts = item.split('/');
        list.push(parts[parts.length - 1]);
      }
      for (let type of config.mediaTypes) {// delete unused media files
        const targetFolder = `content/${request.params.folder}/${type}`;
        if (!fs.existsSync(targetFolder)) {
          continue;
        }
        const files = fs.readdirSync(targetFolder);
        for (let item of files) {
          if (!list.includes(item)) {
            fs.unlinkSync(`${targetFolder}/${item}`);
          }
        }
      }
      const simple = request.query.simple;
      if (currentParams !== '{}' && currentParams !== newParams) {
        resetContentUserData(request.params.folder); // content changed; reset user data
      }
      response.redirect(`/${simple ? 'edit' : 'view'}/${request.params.library}/${request.params.folder}${simple ? '?simple=1' : ''}`);
    }
    catch (error) {
      handleError(error, response);
    }
  },
  // return translations entries for library and dependencies
  ajaxTranslations: async (request, response, next) => {
    try {
      const library = request.params.library;
      const registry = await logic.getRegistry();
      const libraryDirs = await logic.parseLibraryFolders();
      const libFolder = libraryDirs[registry.regular[library].id];
      const libs = await logic.computeDependencies(library, 'view', null, libFolder);
      const translations = {};
      for (let item of request.body.libraries) {
        const entry = libs[registry.reversed[item.split(' ')[0]].shortName];
        const folder = libraryDirs[entry.id];
        const idx = `${entry.id} ${entry.version.major}.${entry.version.minor}`;
        const languageFolder = `${config.folders.libraries}/${folder}/language`;
        const langFile = `${languageFolder}/${request.query.language}.json`;
        if (fs.existsSync(langFile)) {
          translations[idx] = fs.readFileSync(langFile, 'utf-8');
        }
      }
      response.set('Content-Type', 'application/json');
      response.end(JSON.stringify({ success: true, data: translations }));
    }
    catch (error) {
      handleError(error, response);
    }
  },
  // endpoint that lists library data; used as ajax request by the content type editors;
  ajaxLibraries: async (request, response, next) => {
    try {
      const output = await ajaxLibraries({
        library: request.params.library,
        libraries: request.body.libraries,
        machineName: request.query.machineName
      });
      response.set('Content-Type', 'application/json');
      response.end(JSON.stringify(output));
    }
    catch (error) {
      handleError(error, response);
    }
  },
  // html page that initializes and renders h5p content type editors
  edit: async (request, response, next) => {
    try {
      const baseUrl = config.api;
      const library = request.params.library;
      const folder = request.params.folder;
      const registry = await logic.getRegistry();
      const libraryDirs = await logic.parseLibraryFolders();
      if (!await verifySetup(library, response)) {
        return;
      }
      const metadataSemantics = fs.readFileSync(`${require.main.path}/${config.folders.assets}/metadataSemantics.json`, 'utf-8');
      const copyrightSemantics = fs.readFileSync(`${require.main.path}/${config.folders.assets}/copyrightSemantics.json`, 'utf-8');
      const libs = await logic.computeDependencies(library, 'edit', null, libraryDirs[registry.regular[library].id]);
      const jsonContent = fs.readFileSync(`./content/${folder}/content.json`, 'utf8');
      let preloadedJs = [];
      let preloadedCss = [];
      for (let item in libs) {
        if (item == library) {
          continue;
        }
        const entry = libs[item];
        if (!entry.id) {
          continue;
        }
        const libFolder = libraryDirs[entry.id];
        if (!libFolder) {
          continue;
        }
        for (let jsItem of entry.preloadedJs) {
          preloadedJs.push(`"/${config.folders.libraries}/${libFolder}/${jsItem.path}"`);
        }
        for (let cssItem of entry.preloadedCss) {
          preloadedCss.push(`"/${config.folders.libraries}/${libFolder}/${cssItem.path}"`);
        }
      }
      const mathDisplay = (await logic.computeDependencies('h5p-math-display', 'view', null, libraryDirs[registry.regular['h5p-math-display'].id]))['h5p-math-display'];
      const mathDisplayLabel = libraryDirs[mathDisplay.id];
      preloadedJs.push(`"/${config.folders.libraries}/${mathDisplayLabel}/h5p-math-display-mathjax-config.js"`);
      preloadedJs.push(`"/${config.folders.libraries}/${mathDisplayLabel}/h5p-math-display.js"`);
      const libraryConfig = JSON.parse(logic.fromTemplate(fs.readFileSync(`${require.main.path}/${config.folders.assets}/libraryConfig.json`, 'utf-8'), {
        baseUrl,
        mathDisplayLabel
      }));
      const html = fs.readFileSync(`${require.main.path}/${config.folders.assets}/templates/edit.html`, 'utf-8');
      const info = JSON.parse(fs.readFileSync(`content/${folder}/h5p.json`, 'utf-8'));
      info.language = session.language;
      const id = libs[library].id;
      let mainLibrary = {};
      for (let item of info.preloadedDependencies) {
        if (item.machineName == id) {
          mainLibrary = item;
          break;
        }
      }
      manageSession(request.params.folder, {
        language: request.query?.language,
        name: request.query?.session
      }, true);
      const formParams = {
        params: JSON.parse(jsonContent),
        metadata: info
      }
      const labels = await getLangLabels();
      const machineName = `${libs[library].id} ${libs[library].version.major}.${libs[library].version.minor}`;
      const libraryDirectories = JSON.stringify((await ajaxLibraries({ machineName: id })).directories);
      let input = {
        assets: config.folders.assets,
        libraries: config.folders.libraries,
        title: info.title,
        baseUrl,
        ajaxPath: `${baseUrl}/edit/${library}/${folder}/`,
        copyrightSemantics,
        metadataSemantics,
        library,
        folder,
        preloadedCss: preloadedCss.join(',\n'),
        preloadedJs: preloadedJs.join(',\n'),
        l10n: JSON.stringify(l10n),
        machineName,
        version: `${libs[library].version.major}.${libs[library].version.minor}`,
        contentVersion: `${mainLibrary.majorVersion}.${mainLibrary.minorVersion}`,
        id,
        libraryDirectories,
        parameters: he.encode(JSON.stringify(formParams)),
        libraryConfig: JSON.stringify(libraryConfig),
        language: session.language,
        watcher: config.files.watch,
        simple: request.query.simple ? 'hidden' : ''
      }
      input = {...input, ...labels};
      response.set('Content-Type', 'text/html');
      response.end(logic.fromTemplate(html, input));
    }
    catch (error) {
      handleError(error, response);
    }
  },
  // html page that initializes and renders h5p content types
  view: async (request, response, next) => {
    try {
      const baseUrl = config.api;
      const library = request.params.library;
      const folder = request.params.folder;
      const registry = await logic.getRegistry();
      const libraryDirs = await logic.parseLibraryFolders();
      if (!await verifySetup(library, response)) {
        return;
      }
      await logic.upgrade(folder, library);
      const libs = await logic.computeDependencies(library, 'view', null, libraryDirs[registry.regular[library].id]);
      const jsonContent = fs.readFileSync(`./content/${folder}/content.json`, 'utf8');
      const sessions = manageSession(request.params.folder, {
        language: request.query?.language,
        name: request.query?.session
      }, true);
      const userData = getSession(request.params.folder);
      let metadata = await logic.getFile(`content/${folder}/h5p.json`, true);
      metadata.language = session.language;
      metadata = JSON.stringify(metadata);
      let preloadedJs = [];
      let preloadedCss = [];
      for (let item in libs) {
        const entry = libs[item];
        if (!entry.id) {
          continue;
        }
        const libFolder = libraryDirs[entry.id];
        if (!libFolder) {
          continue;
        }
        for (let jsItem of entry.preloadedJs) {
          preloadedJs.push(`/${config.folders.libraries}/${libFolder}/${jsItem.path}`);
        }
        for (let cssItem of entry.preloadedCss) {
          preloadedCss.push(`/${config.folders.libraries}/${libFolder}/${cssItem.path}`);
        }
      }
      const mathDisplay = (await logic.computeDependencies('h5p-math-display', 'view', null, libraryDirs[registry.regular['h5p-math-display'].id]))['h5p-math-display'];
      const mathDisplayLabel = libraryDirs[mathDisplay.id];
      preloadedJs.push(`/${config.folders.libraries}/${mathDisplayLabel}/h5p-math-display-mathjax-config.js`);
      preloadedJs.push(`/${config.folders.libraries}/${mathDisplayLabel}/h5p-math-display.js`);
      const libraryConfig = JSON.parse(logic.fromTemplate(fs.readFileSync(`${require.main.path}/${config.folders.assets}/libraryConfig.json`, 'utf-8'), {
        baseUrl,
        mathDisplayLabel
      }));
      const html = fs.readFileSync(`${require.main.path}/${config.folders.assets}/templates/view.html`, 'utf-8');
      const info = JSON.parse(fs.readFileSync(`content/${folder}/h5p.json`, 'utf-8'));
      const id = libs[library].id;
      let mainLibrary = {};
      for (let item of info.preloadedDependencies) {
        if (item.machineName == id) {
          mainLibrary = item;
          break;
        }
      }
      const machineName = `${id} ${libs[library].version.major}.${libs[library].version.minor}`;
      const labels = await getLangLabels();
      const libraryDirectories = JSON.stringify((await ajaxLibraries({ machineName: id })).directories);
      let input = {
        assets: config.folders.assets,
        libraries: config.folders.libraries,
        title: JSON.stringify(info.title),
        baseUrl,
        library,
        folder,
        session: session.name,
        sessions: JSON.stringify(sessions),
        machineName,
        version: `${libs[library].version.major}.${libs[library].version.minor}`,
        contentVersion: `${mainLibrary.majorVersion}.${mainLibrary.minorVersion}`,
        id,
        fullscreen: libs[library].fullscreen,
        libraryDirectories,
        jsonContent: JSON.stringify(jsonContent),
        preloadedCss: JSON.stringify(preloadedCss),
        preloadedJs: JSON.stringify(preloadedJs),
        l10n: JSON.stringify(l10n),
        libraryConfig: JSON.stringify(libraryConfig),
        language: session.language,
        metadata,
        contentUserData: JSON.stringify(userData.resume),
        watcher: config.files.watch,
        themeControls: config.themeControls ?? false,
        simple: request.query.simple ? 'hidden' : '',
        saveFreq: config.saveFreq
      }
      input = {...input, ...labels};
      response.set('Content-Type', 'text/html');
      response.end(logic.fromTemplate(html, input));
    }
    catch (error) {
      handleError(error, response);
    }
  }
}

/**
 * Bilibili WBI signing helpers.
 * The WBI signature is required by api.bilibili.com for /x/player/wbi/* endpoints
 * since the 2023 anti-bot update. See:
 *   https://github.com/BACNext/bilibili-API-collect-backup/blob/master/docs/misc/sign/wbi.md
 *
 * Algorithm:
 *   1. Fetch /x/web-interface/nav → get img_key + sub_key (32 chars each)
 *   2. raw_wbi_key = img_key + sub_key (~64 chars)
 *   3. mixin_key = pick 32 chars from raw_wbi_key by indices in MIXIN_KEY_ENC_TAB (64 entries)
 *   4. w_rid = md5(sorted_encoded_query + wts + mixin_key)
 */
const biliMixinKeyEncTab = [
  46, 47, 18, 2, 53, 8, 23, 32, 15, 50, 10, 31, 58, 3, 45, 35,
  27, 43, 5, 49, 33, 9, 42, 19, 29, 28, 14, 39, 12, 38, 41, 13,
  37, 48, 7, 16, 24, 55, 40, 61, 26, 17, 0, 1, 60, 51, 30, 4,
  22, 25, 54, 21, 56, 59, 6, 63, 57, 62, 11, 36, 20, 34, 44, 52
];
let _biliWbiCache = { keys: null, expiresAt: 0 };
const biliGetWbiKeys = async () => {
  if (_biliWbiCache.keys && Date.now() < _biliWbiCache.expiresAt) {
    return _biliWbiCache.keys;
  }
  const nav = await axios.get('https://api.bilibili.com/x/web-interface/nav', {
    timeout: 8000,
    headers: {
      'User-Agent': 'Mozilla/5.0 h5p-cli-bilibili-downloader',
      'Referer': 'https://www.bilibili.com'
    }
  });
  const wbiImg = nav.data && nav.data.data && nav.data.data.wbi_img;
  if (!wbiImg) {
    throw new Error('Bilibili /nav response missing wbi_img');
  }
  const fileFromUrl = (u) => (u.split('/').pop() || '').split('.')[0] || '';
  _biliWbiCache.keys = {
    imgKey: fileFromUrl(wbiImg.img_url),
    subKey: fileFromUrl(wbiImg.sub_url)
  };
  _biliWbiCache.expiresAt = Date.now() + 60 * 60 * 1000; // 1h
  return _biliWbiCache.keys;
};
const biliWbiSign = async (params) => {
  const { imgKey, subKey } = await biliGetWbiKeys();
  // Concatenate first, then pick by table indices (per B站 docs).
  const rawWbiKey = imgKey + subKey;
  const mixinKey = biliMixinKeyEncTab.map((i) => rawWbiKey[i] || '').join('').slice(0, 32);
  const sanitize = (v) => (v + '').replace(/[!'()*]/g, '');
  const sortedKeys = Object.keys(params).sort();
  // encodeURIComponent yields %20 for spaces and uppercase hex — matches B站 expectations.
  // Per B站 docs: md5( sorted_encoded_query + wts + mixin_key ), where wts is appended
  // to the query (NOT inserted in its sort position). Both yield the same final string
  // because we encode the unsorted-includes-wts path and append — we just need a `&` between.
  const query = sortedKeys
    .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(sanitize(params[k]))}`)
    .join('&');
  const wts = Math.floor(Date.now() / 1000);
  const w_rid = crypto.createHash('md5').update(`${query}&wts=${wts}${mixinKey}`).digest('hex');
  const signed = {};
  sortedKeys.forEach((k) => { signed[k] = params[k]; });
  signed.wts = wts;
  signed.w_rid = w_rid;
  return signed;
};

/**
 * Validate file for upload by mime type and extension.
 * @param {string} uploadFieldType Upload field type.
 * @param {string} mimeType File's mime type.
 * @param {string} extension File's extension.
 * @returns {string} Error message or 'OK'.
 */
const validateFileForUpload = (uploadFieldType, mimeType, extension) => {
  let allowed;

  // Set allowed extensions per mime type depending on upload field type
  switch (uploadFieldType) {
    // Image upload field
    case 'image':
      allowed = {
        'image/png': ['png'],
        'image/jpeg': ['jpg', 'jpeg'],
        'image/gif': ['gif'],
      };
      break;

    // Audio upload field
    case 'audio':
      allowed = {
        'audio/mpeg': ['mp3'],
        'audio/mp3': ['mp3'],
        'audio/mp4': ['m4a'],
        'audio/x-wav': ['wav'],
        'audio/wav': ['wav'],
        'audio/ogg': ['ogg'],
      };
      break;

    // Video upload field
    case 'video':
      allowed = {
        'video/mp4': ['mp4'],
        'video/webm': ['webm'],
        'video/ogg': ['ogv'],
      };
      break;

    // File upload field
    case 'file':
      const allowedExtensions = config.files.patterns.allowed.toString()
        .replace(/[^a-zA-Z0-9|]/g, '')
        .split('|');
      allowed = { '*': allowedExtensions }; // Allow allowedExtensions for all mime types
      break;

    default:
      allowed = {};
  }

  const isExtensionAllowed = (allowed[mimeType] ?? allowed['*'] ?? []).includes(extension);
  const message = isExtensionAllowed ? 'OK' : `Invalid ${uploadFieldType} file format.`;
  const extensionsToUse = isExtensionAllowed ? '' : listExtensions(Object.values(allowed).flat());

  return [message, extensionsToUse].filter(Boolean).join(' ');
}

/**
 * List extension options as human language string.
 * @param {string[]} extensions List of extensions.
 * @returns {string} Human language string.
 */
const listExtensions = (extensions = []) => {
  if (!Array.isArray(extensions) || !extensions.length) {
    return '';
  }
  else if (extensions.length === 1) {
    return `Use ${extensions[0]}.`;
  }
  else {
    return `Use ${extensions.slice(0, -1).join(', ')} or ${extensions.slice(-1)}.`;
  }
};

// parses content.json objects for entries of file type
const parseContentFiles = (entries) => {
  let toDo = [];
  let list = [];
  const output = {};
  const valid = ['path', 'mime'];
  const parseList = () => {
    toDo = [];
    for (let obj of list) {
      for (let attr in obj) {
        if (valid.includes(attr) && typeof attr == 'string') {
          output[obj.path] = obj;
          continue;
        }
        if (typeof obj[attr] == 'object' && !Array.isArray(obj[attr])) {
          toDo.push(obj[attr]);
        }
        if (Array.isArray(obj[attr])) {
          toDo = toDo.concat(obj[attr]);
        }
      }
    }
    list = toDo;
  }
  list = entries;
  while (list.length) {
    parseList();
  }
  return output;
}
/* generates lists of JavaScript & CSS files to load
as well as translations and directories entries for use in content types */
const computePreloaded = async (library, baseUrl) => {
  const registry = await logic.getRegistry();
  const libraryDirs = await logic.parseLibraryFolders();
  const libs = await logic.computeDependencies(library, 'edit', null, libraryDirs[registry.regular[library].id]);
  const directories = {};
  const translations = {};
  const languages = [];
  let preloadedJs = [];
  let preloadedCss = [];
  for (let item in libs) {
    const entry = libs[item];
    if (!entry.id) {
      continue;
    }
    const folder = libraryDirs[entry.id];
    if (!folder) {
      continue;
    }
    const label = `${entry.id}-${entry.version.major}.${entry.version.minor}.${entry.version.patch}`;
    const languageFolder = `${config.folders.libraries}/${folder}/language`;
    const langFile = `${languageFolder}/${session.language}.json`;
    if (fs.existsSync(langFile)) {
      translations[entry.id] = JSON.parse(fs.readFileSync(langFile, 'utf-8'));
    }
    if (!languages.length && fs.existsSync(languageFolder)) {
      const langFiles = fs.readdirSync(languageFolder);
      for (let item of langFiles) {
        const id = (item.replace(/^\./, "")).split('.')[0];
        languages.push(id);
      }
    }
    if (item == library && entry.requiredBy.length == 1) {
      let required = false;
      for (let obj of entry.editorDependencies) {
        if (obj.machineName == entry.id) {
          required = true;
        }
      }
      if (!required) {
        continue;
      }
    }
    for (let jsItem of entry.preloadedJs) {
      preloadedJs.push(`${baseUrl}/${config.folders.libraries}/${folder}/${jsItem.path}`);
    }
    for (let cssItem of entry.preloadedCss) {
      preloadedCss.push(`${baseUrl}/${config.folders.libraries}/${folder}/${cssItem.path}`);
    }
    directories[folder] = label;
  }
  return { library, preloadedJs, preloadedCss, languages, translations, directories };
}
const ajaxLibraries = async (options) => {
  const baseUrl = config.api;
  const registry = await logic.getRegistry();
  const libraryDirs = await logic.parseLibraryFolders();
  let libraries = [options.library];
  if (Array.isArray(options.libraries)) {
    libraries = [];
    for (let item of options.libraries) {
      item = item.split(' ')[0];
      if (!registry.reversed[item] || !libraryDirs[item]) {
        continue;
      }
      libraries.push(registry.reversed[item].shortName);
    }
  }
  if (options.machineName) {
    libraries = [];
    libraries.push(registry.reversed[options.machineName].shortName);
  }
  const toDo = [];
  for (let item of libraries) {
    toDo.push(computePreloaded(item, baseUrl));
  }
  const preloaded = await Promise.all(toDo);
  let output;
  if (options.machineName) {
    const library = libraries[0];
    const libs = await logic.computeDependencies(library, 'edit', null, libraryDirs[registry.regular[library].id]);
    const version = libs[library].version;
    const folder = libraryDirs[libs[library].id];
    output = {
      name: libs[library].id,
      version,
      title: libs[library].title,
      upgradesScript: `${baseUrl}/${config.folders.libraries}/${folder}/upgrades.js`,
      semantics: JSON.parse(fs.readFileSync(`${config.folders.libraries}/${folder}/semantics.json`, 'utf-8')),
      language: null,
      defaultLanguage: null,
      languages: preloaded[0].languages,
      javascript: preloaded[0].preloadedJs,
      css: preloaded[0].preloadedCss,
      translations: preloaded[0].translations,
      directories: preloaded[0].directories
    }
  }
  else {
    output = [];
    for (let item of preloaded) {
      const library = item.library;
      const libs = await logic.computeDependencies(library, 'edit', null, libraryDirs[registry.regular[library].id]);
      output.push({
        uberName: `${libs[library].id} ${libs[library].version.major}.${libs[library].version.minor}`,
        name: libs[library].id,
        majorVersion: libs[library].version.major,
        minorVersion: libs[library].version.minor,
        title: libs[library].title,
        runnable: libs[library].runnable,
        restricted: false,
        metadataSettings: libs[library].metadataSettings
      });
    }
  }
  return output;
}
const handleError = (error, response) => {
  console.log(error);
  response.set('Content-Type', 'application/json');
  response.end(JSON.stringify({ error: error.toString() }));
}
const verifySetup = async (library, response) => {
  const setupStatus = await logic.verifySetup(library);
  if (!setupStatus.ok) {
    session.status = `"${library}" is not properly set up. Please run "h5p setup ${library}" for setup.
For a setup status report run "h5p verify ${library}".`;
    response.redirect(`/dashboard`);
    return false;
  }
  else {
    return true;
  }
}
const manageSession = (folder, options, getSessions) => {
  for (let key in options) {
    if (typeof options[key] !== 'undefined') {
      session[key] = options[key];
    }
  }
  const sessionFolder = `content/${folder}/sessions`;
  const sessionFile = `${sessionFolder}/${session.name}.json`;
  if (folder && !fs.existsSync(sessionFolder)) {
    fs.mkdirSync(sessionFolder);
  }
  if (folder && session.name != 'null' && !fs.existsSync(sessionFile)) {
    fs.writeFileSync(sessionFile, JSON.stringify({
      resume: []
    }));
  }
  if (folder && getSessions) {
    const files = fs.readdirSync(sessionFolder);
    return files;
  }
  return [];
}
const getSession = (folder) => {
  const dataFile = `content/${folder}/sessions/${session.name}.json`;
  let userData = {};
  if (fs.existsSync(dataFile)) {
    userData = JSON.parse(fs.readFileSync(dataFile, 'utf-8'));
  }
  return userData;
}
const getLangLabels = async () => {
  let langFile = `${require.main.path}/${config.folders.assets}/languages/${session.language}.json`;
  if (!fs.existsSync(langFile)) {
    langFile = `${config.folders.assets}/languages/en.json`;
  }
  return await logic.getFile(langFile, true);
}

 /* Reset content user data.
 * @param {string} folder Folder name (contentId) if content to reset user data for.
 */
const resetContentUserData = (folder) => {
  const sessionsDir = `content/${folder}/sessions`;
  fs.readdirSync(sessionsDir).forEach((file) => {
    if (path.extname(file) !== '.json') {
      return;
    }
    const dataFile = path.join(sessionsDir, file);
    const data = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
    data.resume.forEach(entry => {
      entry.state = null; // Means to reset state for H5P core
    });
    fs.writeFileSync(dataFile, JSON.stringify(data, null, 2));
  });
};
