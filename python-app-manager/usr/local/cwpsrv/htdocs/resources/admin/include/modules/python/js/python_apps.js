let app_list = null;
function checkpythonAppsList(){
    if(app_list === null){
        loadpythonAppList(function(){
            renderpythonAppList();
            $('#_python_apps_list_loader').fadeOut('fast', function(){
                $('#_python_apps_list_wrapper').fadeIn('fast');
            });
            setTimeout(function () {
                listenForStatusChanges();
            }, 5000);
        });
    }else{
        listenForStatusChanges();
    }
}
function listenForStatusChanges(){
    requestStatusChanges(function(status_list){
        appUpdateStatusList(status_list);
        if ($('#python_apps_tab').is(':visible')){
            setTimeout(function () {
                listenForStatusChanges();
            }, 5000);
        }
    });
    
}
function appUpdateStatusList(status_list){
    status_list.forEach(function(app){
        updateStatusAppTr(app.key, app.status);
    });
}
function cancelFormpythonApp(){
    // Collapse env vars if open
    if ($('#_python_envars_list_container').is(':visible')) {
        $('#_python_envvars_collapse').trigger('click');
    }

    // Fade out the form, then fade in the list
    $('#_python_apps_newform_window').fadeOut(200, function() {
        $('#_python_apps_list_container').fadeIn(200);

        // Reset form fields after hiding
        $('#_python_app_desc_name').val('');
        $('#_python_app_mode').val('development');
        $('#_python_apps_newform_wrapper .error-field').removeClass('error-field');
        $('#_python_app_start_file').val('');
        $('#_python_app_uri').val('');
        $('#_python_app_port').val('');
        $('#python_app_quick_actions_container').hide();
        $('#python_app_quick_actions_container').removeClass('is-running');

        // Reset default Python version
        let def_ver = version_list.find(function (version) {
            return version.default === true;
        });
        if (def_ver !== undefined){
            $('#_python_app_form_python_select').val(def_ver.ver);
        }

        // Reset paths and selectors
        $('#dirsel').text('/home/');
        restoreAppPath();
        $('#python_url_selector_select').html(USER_FIRST_HTML);
        $('#python_user_selector_').val('');
        $('#python_user_selector_').trigger('change');

        // Hide loader
        $('#_python_apps_loader').hide();
        // Clear env vars container
        $('#_python_envars_list_container').html('');
    });
}
function envVarTemplateHTML(index, key, val){
    return '<div class="row row-app-form app-env-var-item" id="_python_apps_envar_' + index + '">' +
                '<div class="col-md-5">' +
                    '<input type="text" value="' + (key === undefined ? '' : key) + '" class="form-control env-var-key">' +
                '</div>' +
                '<div class="col-md-5">' +
                    '<input type="text" value="' + (val === undefined ? '' : val) + '" class="form-control env-var-value"">' +
                '</div>' +
                '<div class="col-md-2 env-vars-btn-container">' +
                    '<button class="btn btn-danger" onclick="deleteEnvVarApp(this)"><i class="fa fa-trash"></i></button>' +
                    '<button class="btn btn-primary" onclick="newEnvVarApp(this)"><i class="fa fa-plus"></i></button>' +
                '</div>' +
            '</div>';
}
function emptyEnvVarsAppRender(){
    $('#_python_envars_list_header').slideUp('fast');
    $('#_python_envars_list_container').html('<div class="python-empty-env-vars"><button onclick="addInitialEnvVar()" class="btn btn-success">Add environment variable</button></div>');
}
function deleteEnvVarApp(elem){
    $(elem).closest('.row-app-form').slideUp('fast', function(){
        $(this).remove();
        if ($('.app-env-var-item').length < 1) {
            emptyEnvVarsAppRender();
        }
    });
}
function addInitialEnvVar(){
    $('#_python_envars_list_container').html('');
    newEnvVarApp();
}
function newEnvVarApp(){
    $('#_python_envars_list_header').slideDown('fast');
    let index = $('#_python_envars_list_container .row-app-form').length + 1;
    let html_vars = envVarTemplateHTML(index);
    $('#_python_envars_list_container').append(html_vars);
}
function saveNewpythonApp(){
    let valid = true;
    $('#_python_apps_newform_wrapper .required-data:not(.select2-container)').each(function(){
        let err_placement = $(this).data('error-place') !== undefined ? $(this).data('error-place') : this;
        if($(this).val() == ''){
            $(err_placement).addClass('error-field');
            if (valid === true){
                $(this).focus();
                valid = false;
            }
        }else{
            $(err_placement).removeClass('error-field');
        }
    });
    if ($('#python_url_selector_domain').val() != '' && $('#_python_app_port').val() == ''){
        $('#_python_app_port').addClass('error-field')
        if (valid === true) {
            $('#_python_app_port').focus();
            valid = false;
        }
    }else{
        $('#_python_app_port').removeClass('error-field');
    }
    if(!valid){
        $.gritter.add({
            title: 'Required data',
            text: 'Requiered fields are marked in red',
            time: 3500,
            close_icon: '',
            icon: 'icomoon-icon-power',
            class_name: 'error-notice'
        });
    }else{
        let data_app = getAppDataFromForm();
        let type_val = $('#_python_app_form_type').val();
        let data_request = 'type=' + (type_val !== 'new' ? 'editing&key_id=' + type_val : 'new') + '&app=' + JSON.stringify(data_app);
        $('#_python_apps_loader_title').text('Saving application, please wait...');
        slideToggle('#_python_apps_loader', '#_python_apps_newform_window', function(){
            sendRequestSaveApp(data_request, function (resp_data) {
                app_list = resp_data.list;
                renderpythonAppList();
                cancelFormpythonApp();
            }, function () {
                slideToggle('#_python_apps_newform_window', '#_python_apps_loader');
            });
        });
    }
}
function isNumber(evt) {
    evt = (evt) ? evt : window.event;
    var charCode = (evt.which) ? evt.which : evt.keyCode;
    if (charCode > 31 && (charCode < 48 || charCode > 57)) {
        return false;
    }
    return true;
}
function getAppDataFromForm(){

    let env_variables = [];
    $('#_python_envars_list_container .app-env-var-item').each(function(){
        let key = $(this).find('.env-var-key').val();
        if(key !== ''){
            env_variables.push({
                key: key,
                value: $(this).find('.env-var-value').val(),
            });
        }
    });
    return {
        type: 'python',
        version: $('#_python_app_form_python_select').val(),
        name: $('#_python_app_desc_name').val(),
        mode: $('#_python_app_mode').val(),
        path: $('#dirsel').text(),
        user: $("#python_user_selector_").val(),
        url: $('#python_url_selector_domain').val(),
        extra_info: {
            startup_file: $('#_python_app_start_file').val(),
            uri: $('#_python_app_uri').val(),
            port: $('#_python_app_port').val(),
            env_vars: env_variables
        }
    }
}
function renderEnvVars(env_vars){
    let html_vars = '';
    if (env_vars === undefined || env_vars.length < 1){
        emptyEnvVarsAppRender();
    }else{
        let index = 1;
        env_vars.forEach(function (env_var) {
            // console.log(`${property}: ${env_vars[property]}`);
            html_vars += envVarTemplateHTML(index, env_var.key, env_var.value);
            index++;
        });
        $('#_python_envars_list_container').html(html_vars);
        if(!$('#_python_envars_list_container').is(':visible')){
            $('#_python_envvars_collapse').trigger('click');
        }
    }
}
function addNewpythonApp(){
    $('#_python_form_title').text('Adding new python application.');
    $('#_python_app_form_type').val('new');
    renderEnvVars();
     $('#_python_apps_list_container').fadeOut(200, function() {
        $('#_python_apps_newform_window').fadeIn(200);
    });
}
function resetpipInstallModal(){
    $('#_pip_install_log_loading').show();
    $('#_pip_install_log_loader').show();
    $('#_pip_install_log_container').hide();
    $('#_pip_install_log_container_log').html('');
}
function pipInstallpythonApp(elem){
    $('#python_app_quick_actions_container .btn').prop('disabled', true);
    handleButtons(elem, 'fa-angle-right');
    let key = $('#python_app_quick_actions_container').data('key');
    resetpipInstallModal();
    sendpipInstallApp(key, function(response){
        // handleButtons(elem, 'fa-angle-right', true);
        $('#python_app_quick_actions_container .btn').prop('disabled', false);
        $('#modal_pip_install_log').modal('show');
        pipInstallLogger(key);
    }, function(){
        handleButtons(elem, 'fa-angle-right', true);
        $('#python_app_quick_actions_container .btn').prop('disabled', false);
    });
}
function renderpipInstallLog(lines, running){
    index = 0;
    function updateLogpipInstall(){
        if (lines.length > index){
            let log_line = '<p>' + (lines[index] === '' ? '>' : lines[index]) + '</p>';
            $('#_pip_install_log_container_log').append(log_line);
            index++;
            $("#_pip_install_log_container_log p").last().attr("tabindex", -1).focus();
            setTimeout(function(){
                updateLogpipInstall();
            },100);
        }else if(running !== true){
            $.gritter.add({
                title: 'Success',
                text: 'pip Install complete.',
                time: 5500,
                close_icon: '',
                icon: 'icomoon-icon-power',
                class_name: 'success-notice'
            });
            $('#_pip_install_log_container_log').append('<h5>pip Install completed!</h5>');
            $("#_pip_install_log_container_log h5").last().attr("tabindex", -1).focus();
            $('#_pip_install_log_loading').slideUp('fast');
            handleButtons('#_pip_install_btn_form', 'fa-angle-right', true)
        }
    }
    if (!$('#_pip_install_log_container').is(':visible')) {
        $('#_pip_install_log_loader').fadeOut('fast', function(){
            $('#_pip_install_log_container').fadeIn('fast');
        });
    }
    updateLogpipInstall();
}
function pipInstallLogger(key){
    requestpipInstallLog(key, function(resp_data){
        if (resp_data.pid_running === true){
            setTimeout(function(){
                pipInstallLogger(key);
            }, 1000);
        }
        renderpipInstallLog(resp_data.lines, resp_data.pid_running);
    });
}
function editpythonAppWindow(app_data){
    $('#python_user_selector_').val(app_data.user); // Select the option with a value of '1'
    $('#python_user_selector_').trigger('change');
     //showAppDirSel(e.val);
    renderDomainForApps(app_data.user);
    $('#python_url_selector_domain').val(app_data.url); // Select the option with a value of '1'
    $('#python_url_selector_domain').trigger('change');
    $('#dirsel').text(app_data.path);
    $('#_python_path_wrapper .python-select-user-empty').fadeOut('fast', function () {
        $('#_python_path_selector_wrapper').fadeIn('fast');
    });
    $('#_python_app_desc_name').val(app_data.name);
    $('#_python_app_mode').val(app_data.mode);
    $('#_python_app_uri').val(app_data.extra_info.uri === undefined ? '' : app_data.extra_info.uri);
    $('#_python_app_port').val(app_data.extra_info.port);
    
    if (app_data.status === 'running'){
        $('#python_app_quick_actions_container').addClass('is-running');
    }
    if (app_data.pip_install_running === true){
        handleButtons('#_pip_install_btn_form', 'fa-angle-right');
        resetpipInstallModal();
        $('#modal_pip_install_log').modal('show');
        pipInstallLogger(app_data.key);
    }
    $('#python_app_quick_actions_container').data('key', app_data.key);
    $('#python_app_quick_actions_container').data('name', app_data.name);
    $('#python_app_quick_actions_container').data('cwp-key', app_data.cwp_key);
    $('#python_app_quick_actions_container').show();
    $('#_python_app_form_python_select').val(app_data.version);
    $('#_python_app_start_file').val(app_data.extra_info.startup_file);
    renderEnvVars(app_data.extra_info.env_vars);
    $('#_python_apps_loader').hide();
    $('#_python_apps_newform_window').show();
}

function editpythonApp(app_key){
    $('#_python_apps_loader_title').text('Loading application info, please wait...');
    $('#_python_app_form_type').val(app_key);
    slideToggle('#_python_apps_loader', '#_python_apps_list_container', function(){
        loadpythonAppInfo(app_key, function (resp_data) {
            $('#_python_form_title').text('Edit application.');
            editpythonAppWindow(resp_data.info);
        }, function () {
            slideToggle('#_python_apps_list_container', '#_python_apps_loader');
        });
    });
    
}
// function newAppFromVersion(ver) {
//     $('#_python_form_title').text('Adding new python application.');
//     $('#_python_apps_list_container').hide();
//     $('#_python_apps_newform_window').show(); 
//     $('').trigger('click');
// }
function confirmAppDeletion(elem, app_name, index){
    $('#confirm_app_delete_name').text(app_name)
    $('#_python_app_confirm_del_btn').unbind('click').click(function(){
        let tr_delete = $('#_python_apps_item_' + index);
        tr_delete.addClass('deleting_tr');
        tr_delete.find('.btn').prop('disabled', true);
        function resetTR() {
            tr_delete.removeClass('deleting_tr');
            tr_delete.find('.btn').prop('disabled', false);
        }
        handleButtons(elem, 'fa-trash');
        $('#modal_app_delete_confirm').modal('hide');
        let key = $(elem).data('key');
        sendDeleteApplication(key, function(){
            tr_delete.slideUp('fast', function () {
                apps_table.row(this).remove().draw();
            });
            resetTR();
        },function(){
            resetTR();
            handleButtons(elem, 'fa-trash', true);
        });
    });
    $('#modal_app_delete_confirm').modal('show');
}
// function editpythonApplication(elem){
//     let app_data = $(elem).data('app');
//     console.log('app_data',app_data);
// }
function restartApplication(elem, index){
    handleButtons(elem, 'fa-refresh');
    let tr_app = $('#_python_apps_item_' + index);
    tr_app.addClass('deleting_tr');
    function resetTR() {
        tr_app.removeClass('deleting_tr');
        tr_app.find('.btn').prop('disabled', false);
        handleButtons(elem, 'fa-refresh', true);
    }
    let app_key = tr_app.data('key');
    let cwp_key = tr_app.data('cwpkey');
    handleAppStatus('restart&cwp_key=' + cwp_key + '&key=' + app_key, function (response){
        if(response.app_status != 'running'){
            $(elem).fadeOut('fast');
            let status_btn = $('#_python_apps_status_btn_' + index)
            status_btn.removeClass('btn-success').addClass('btn-danger');
        }else{
            $.gritter.add({
                title: 'Success',
                text: 'Application was restarted successfully.',
                time: 5500,
                close_icon: '',
                icon: 'icomoon-icon-power',
                class_name: 'success-notice'
            });
            updateStatusAppTr(app_key, response.app_status)
        }
        resetTR();
    }, function () {
        resetTR();
    });
}
function pythonAppStatus(elem, index){
    let status = $(elem).data('status');
    let action = 'stop';
    let curr_ico = 'fa-stop';
    let next_ico = 'fa-play';
    let curr_btn = 'btn-success';
    let next_btn = 'btn-danger';
    let next_status = 'stoped';
    let next_title = 'Start application';
    let message = 'stoped';
    if (status !== 'running'){
        action = 'start';
        next_ico = 'fa-stop';
        curr_ico = 'fa-play';
        next_btn = 'btn-success';
        curr_btn = 'btn-danger';
        next_status = 'running';
        next_title = 'Stop application';
        message = 'started'
    }
    let tr_app = $('#_python_apps_item_' + index);
    tr_app.addClass('deleting_tr');
    tr_app.find('.btn').prop('disabled', true);
    function resetTR(){
        tr_app.removeClass('deleting_tr');
        tr_app.find('.btn').prop('disabled', false);
    }
    let app_key = tr_app.data('key');
    let cwp_key = tr_app.data('cwpkey');
    handleButtons(elem, curr_ico);
    handleAppStatus(action + '&cwp_key=' + cwp_key + '&key=' + app_key, function(resp_data){
        if (action == 'stop' || (action == 'start' && resp_data.app_status === 'running')){
            $(elem).addClass(next_btn).removeClass(curr_btn);
            $(elem).data('status', next_status);
            $(elem).attr('title', next_title);
            $(elem).attr('data-original-title', next_title);
            updateStatusAppTr(app_key, resp_data.app_status);
            $.gritter.add({
                title: 'Success',
                text: 'The application was ' + message + ' successfully.',
                time: 5500,
                close_icon: '',
                icon: 'icomoon-icon-power',
                class_name: 'success-notice'
            });
            handleButtons(elem, next_ico, true);
        }else{
            $.gritter.add({
                title: 'Error',
                text: 'Application can not start',
                time: 3500,
                close_icon: '',
                icon: 'icomoon-icon-power',
                class_name: 'error-notice'
            });
            handleButtons(elem, curr_ico, true);
        }
        resetTR();
    }, function(){
        resetTR();
        handleButtons(elem, curr_ico, true);
    });
}
function pythonAppStatusInForm(elem, type){
    // handleButtons(elem, curr_ico);
    let ico_btn = 'fa-play';
    let message = 'started';
    if (type == 'stop'){
        ico_btn = 'fa-stop'
        message = 'stopped'
    } else if (type == 'restart'){
        ico_btn = 'fa-refresh'
        message = 'restarted'
    }
    let cwp_key = $('#python_app_quick_actions_container').data('cwp-key');
    let app_key = $('#python_app_quick_actions_container').data('key');
    handleButtons(elem, ico_btn);
    $('#python_app_quick_actions_container .btn').prop('disabled', true);
    $('.python-app-form-btn').prop('disabled', true);
    function resetButtons(){
        $('#python_app_quick_actions_container .btn').prop('disabled', false);
        $('.python-app-form-btn').prop('disabled', false);
        handleButtons(elem, ico_btn, true);
    }
    handleAppStatus(type + '&cwp_key=' + cwp_key + '&key=' + app_key, function(resp_data){
        if ((type == 'start' || type == 'restart') && resp_data.app_status === 'running'){
            $('#python_app_quick_actions_container').addClass('is-running');
        }else if(type == 'stop'){
            $('#python_app_quick_actions_container').removeClass('is-running');
        }else{
            $.gritter.add({
                title: 'Error',
                text: 'Application can not start',
                time: 3500,
                close_icon: '',
                icon: 'icomoon-icon-power',
                class_name: 'error-notice'
            });
            resetButtons();
            return;
        }
        $.gritter.add({
            title: 'Success',
            text: 'The application was ' + message + ' successfully.',
            time: 5500,
            close_icon: '',
            icon: 'icomoon-icon-power',
            class_name: 'success-notice'
        });
        resetButtons();
        updateStatusAppTr(app_key, resp_data.app_status)
    }, function(){
        resetButtons();
    });
}
function updateStatusAppTr(appkey, status){
    let class_circle = 'text-success';
    let btn_class_new = 'btn-danger';
    let btn_class_old = 'btn-success';
    let btn_ico_new = 'fa-stop';
    let btn_ico_old= 'fa-play';
    let next_title = "Stop application";
    if(status != 'running'){
        class_circle = 'text-danger';
        btn_class_new = 'btn-success';
        btn_class_old = 'btn-danger';
        btn_ico_new = 'fa-play';
        btn_ico_old = 'fa-stop';
        next_title = "Start application";
        $('.app-tr-' + appkey).find('.btn-restart-app').fadeOut('fast');
    }else{
        $('.app-tr-' + appkey).find('.btn-restart-app').fadeIn('fast');
    }
    // if (status !== 'running') {
    //     $('#_python_apps_restart_btn_' + index).fadeIn('fast');
    // } else {
    //     $('#_python_apps_restart_btn_' + index).fadeOut('fast');
    // }
    $('.app-tr-' + appkey).find('.btn-status_main').removeClass(btn_class_old).addClass(btn_class_new).attr('data-original-title', next_title);
    $('.app-tr-' + appkey).find('.btn-status_main i').removeClass(btn_ico_old).addClass(btn_ico_new);
    $('.app-tr-' + appkey).find('.status-app-container i').removeClass().addClass('fa fa-circle ' + class_circle);
    $('.app-tr-' + appkey).find('.status-app-container span').text(status);
}
function refeshpythonAppLog(elem){
    $('#python_app_log_wrapper').fadeOut('fast', function(){
        $('#python_app_log_loader').fadeIn('fast');
        let key = $(elem).data('key');
        let lines = $('#_python_app_logger_lines_qty').val();
        requestAppLog(key, lines, function (resp) {
            $('#python_app_log_container').html(resp.log.map(function (log_line) {
                return '<p>' + log_line + '</p>';
            }).join(''));
            $('#python_app_log_loader').fadeOut('fast', function () {
                $('#python_app_log_wrapper').fadeIn('fast');
            });
        }, function () {
            $('#modal_python_app_log').modal('hide');
        });
    });
}
function pythonAppViewLogInForm(){ 
    let key = $('#python_app_quick_actions_container').data('key');
    let name = $('#python_app_quick_actions_container').data('name'); 
    viewpythonAppLog(name, key);
}
function viewpythonAppLog(name, key){
    $('#_python_app_logger_lines_qty').val(20);
    $('#_python_app_logger_refresh_btn').data('key', key);
    $('#modal_python_app_log_title').text(name + ' log');
    $('#python_app_log_loader').show();
    $('#python_app_log_wrapper').hide();
    $('#modal_python_app_log').modal('show');
    requestAppLog(key, 20, function(resp){
        $('#python_app_log_container').html(resp.log.map(function(log_line){
            return '<p>' + log_line + '</p>';
        }).join(''));
        $('#python_app_log_loader').fadeOut('fast', function(){
            $('#python_app_log_wrapper').fadeIn('fast', function(){
                $("#python_app_log_container p").last().attr("tabindex", -1).focus();
            });
        });
    }, function(){
        $('#modal_python_app_log').modal('hide');
    });
}
function renderpythonAppList(){
    let html_list = '';
    if (app_list.length > 0) {
        let html_content = '';
        index = 1;
        function renderAppUrlLink(app) {
            //let url_title = app.path;
            //let url_href = 'http://' + tomcat_host + ':' + tomcat_port + app.path;
            if (app.url != '' && app.url !== null) {
                let url_href = (app.uri_secured ? 'https' : 'http') + '://' + app.url;
                return '<br/>(<a target="_blank" href="' + url_href + '">' + app.url + '</a>)';
            }
            return '';
        }
        app_list.forEach(function (app) {
            let status_btn = '<button id="_python_apps_status_btn_' + index + '" title="Stop application" data-status="running" onclick="pythonAppStatus(this, ' + index + ')" data-toggle="tooltip" data-placement="top" class="btn btn-danger btn-xs btn-status_main"><i class="fa fa-stop"></i></button>';
            let status_class = 'success';
            let btn_restart = '';
            if (app.status != 'running'){
                status_class = 'danger';
                btn_restart = 'style="display:none"';
                status_btn = '<button id="_python_apps_status_btn_' + index + '" title="Start application" data-status="stoped" onclick="pythonAppStatus(this, ' + index + ')" data-toggle="tooltip" data-placement="top" class="btn btn-success btn-xs btn-status_main"><i class="fa fa-play"></i></button>';
            }
            html_content += '<tr class="app-tr-' + app.key + '" id="_python_apps_item_' + index + '" data-key="' + app.key + '" data-cwpkey="' + app.cwp_key + '">' +
                                '<td>' + app.name + renderAppUrlLink(app) + '</td>' +
                                '<td>' + app.version + '</td>' +
                                '<td>' + app.user + '</td>' +
                                '<td class="status-app-container">' +
                                    '<i class="fa fa-circle text-' + status_class + '" aria-hidden="true"></i> ' + 
                                    '<span>' + app.status + '</span>' +
                                '</td>' +
                                '<td>' + app.mode + '</td>' +
                                '<td>' +
                                    '<div class="python-apps-actions">' +
                                        '<button title="Edit application." data-toggle="tooltip" data-placement="top" onclick="editpythonApp(\'' + app.key + '\')" class="btn btn-primary btn-xs"><i class="fa fa-cogs"></i></button>' +
                                        status_btn +
                                        '<button ' + btn_restart + ' id="_python_apps_restart_btn_' + index + '" onclick="restartApplication(this, ' + index + ')" title="Restart application" data-toggle="tooltip" data-placement="top" class="btn btn-default btn-xs btn-restart-app"><i class="fa fa-refresh"></i></button>' +
                                        '<button class="btn btn-warning btn-xs" title="Delete application" data-toggle="tooltip" data-key="' + app.key + '" data-placement="top" onclick="confirmAppDeletion(this, \'' + app.name + '\',' + index + ')"><i class="fa fa-trash"></i></button>' + 
                                        '<button class="btn btn-default btn-xs" title="View application log" data-toggle="tooltip" data-placement="top" onclick="viewpythonAppLog(\'' + app.name + '\', \'' + app.key + '\')"><i class="fa fa-file-text-o"></i></button>' + 
                                        '<button class="btn btn-default btn-console btn-xs" title="Run command on app" data-toggle="tooltip" data-placement="top" onclick="modalCommandOnApp(\'' + app.name + '\', \'' + app.key + '\')"><i class="fa fa-terminal"></i></button>' + 
                                    '</div>' +
                                '</td>' +
                            '</tr>';
            index++;
        });
        html_list = '<table class="table python_apps_table table-striped table-bordered table-hover">' +
            '<thead>' +
            '<tr role="row">' +
                '<th>App name</th>' +
                '<th style="width:120px">python Version</th>' +
                '<th style="width:140px">User</th>' +
                // '<th>Path</th>' +
                '<th style="width:85px">Status</th>' +
                '<th style="width:85px">Mode</th>' +
                '<th style="width:140px">Actions</th>' +
            '</tr>' +   
            '</thead>' + 
            '<tbody id="contenttr">' +
            html_content +
            '</tbody>' +
            '</table>';
            $('#_python_apps_list_wrapper').html(html_list);
            apps_table = $('.python_apps_table').DataTable({
                "autoWidth": false
            });
    } else {
        html_list = '<div class="python-empty-list-version">' +
                        '<h4>None application created.</h4>' +
                        '<button class="btn btn-primary" onclick="addNewpythonApp()">' +
                            '<i class="fa fa-plus"></i> ' +
                            'dd new application now'
                        '</button>' +
                    '</div>';
        $('#_python_apps_list_wrapper').html(html_list);
    }
    $('[data-toggle="tooltip"]').tooltip();
}
let apps_table = null;
function sortDomainToList(a, b) {
    if (a.domain < b.domain) {
        return -1;
    }
    if (a.domain > b.domain) {
        return 1;
    }
    return 0;
}
const USER_FIRST_HTML = '<div class="python-select-user-empty"><span>First select an user</span></div>';
let domain_list = null;

function restoreAppPath(){
    $('#_python_path_selector_wrapper').fadeOut('fast', function(){
        $('#_python_path_wrapper .python-select-user-empty').fadeIn('fast');
    });
}

function showAppDirSel(user){
    $('#dirsel').text('/home/' + user + '/');

    if($('#_python_path_wrapper .python-select-user-empty').is(':visible')){
        $('#_python_path_wrapper .python-select-user-empty').fadeOut('fast', function () {
            $('#_python_path_selector_wrapper').fadeIn('fast');
        });
    }
}

function renderFormApps(domains, users){

    // domain_list is now built from users (each user contains domains array)
    domain_list = users;

    // domains = domains.sort(sortDomainToList);
    // let html_select = '<select id="python_url_selector_domain">' +
    //                         '<option value="">Bind domain or subdomain</option>';

    // domains.forEach(function(domain){
    //     html_select += '<option value="' + domain.domain_label + '">' + domain.domain_label + '</option>';
    // });

    // html_select +='</select>';

    // $('#python_url_selector_select').html(html_select);

    // $("#python_url_selector_domain").select2({
    //     placeholder: "Bind domain or subdomain",
    //     allowClear: true
    // });

    $('#_python_path_wrapper').append(USER_FIRST_HTML);
    $('#python_url_selector_select').html(USER_FIRST_HTML);

    let html_select = '<select class="required-data" data-error-place="#_python_app_form_user .select2-container a" id="python_user_selector_">' +
        '<option></option>';
                      
    users.forEach(function (user) {
        html_select += '<option value="' + user.user + '">' + user.user + '</option>';
    });

    html_select += '</select>';

    $('#_python_app_form_user').html(html_select);

    $("#python_user_selector_").select2({
        placeholder: "Select a user",
        allowClear: true,
        width: '100%'
    });

    $("#python_user_selector_").on('change', function () {

        let val = $(this).val();

        if(val == '' || val == null){

            restoreAppPath();
            $('#python_url_selector_select').html(USER_FIRST_HTML);

        }else{

            showAppDirSel(val);
            renderDomainForApps(val);
        }

        // setTimeout(function(){
        //     $('#python_user_selector_').val(''); // Select the option with a value of '1'
        //     $('#python_user_selector_').trigger('change'); // Notify any JS components that the value changed
        // }, 5000);

    });

}

function renderDomainForApps(user, domain){

    let html_select = '<select id="python_url_selector_domain">' +
                        '<option></option>';

    let found = false;

    let userObj = domain_list.find(function(u){
        return u.user === user;
    });

    if(userObj && userObj.domains){

        userObj.domains.forEach(function(domain){

            found = true;
            html_select += '<option value="' + domain + '">' + domain + '</option>';

        });

    }

    if(found === false){

        $('#python_url_selector_select').html('<div class="python-no-domains"><span>No domains registered for this user</span></div>')

    }else{

        html_select += '</select>';

        $('#python_url_selector_select').html(html_select);

        $("#python_url_selector_domain").select2({
            placeholder: "Bind domain or subdomain",
            allowClear: true,
            width: '100%'
        });

    }

}
function sendDeleteApplication(app_key, success, cleaner) {
    $.ajax({
        type: "POST",
        url: "./python_ajax.php?ajax=python&acc=delete_app",
        data: 'key_id=' + app_key,
        complete: function (response) {
            let resp_data = {}
            try {
                resp_data = response.hasOwnProperty('responseJson') ? response.responseJson : JSON.parse(response.responseText);
            } catch (error) {
                $.gritter.add({
                    title: 'Error',
                    text: 'An unknown error ocurred.',
                    time: 3500,
                    close_icon: '',
                    icon: 'icomoon-icon-power',
                    class_name: 'error-notice'
                });
                cleaner();
                return;
            }
            if (resp_data.hasOwnProperty('result') && resp_data.result === 'success') {
                success(resp_data);
            } else {
                let message_error = 'An unknown error ocurred.';
                if (resp_data.hasOwnProperty('code')) {
                    if (resp_data.code == 2) {
                        message_error = '';
                    } else if (resp_data.code == 1) {
                        message_error = '';
                    }
                }
                $.gritter.add({
                    title: 'Error',
                    text: message_error,
                    time: 3500,
                    close_icon: '',
                    icon: 'icomoon-icon-power',
                    class_name: 'error-notice'
                });
                cleaner();
            }
        }
    });
} 
function requestpipInstallLog(key, success, cleaner) {
    $.ajax({
        type: "POST",
        url: "./python_ajax.php?ajax=python&acc=app_pip_logger",
        data: 'key=' + key,
        complete: function (response) {
            let resp_data = {}
            try {
                resp_data = response.hasOwnProperty('responseJson') ? response.responseJson : JSON.parse(response.responseText);
            } catch (error) {
                return;
            }
            if (resp_data.hasOwnProperty('result') && resp_data.result === 'success') {
                success(resp_data);
            }
        }
    });
}
function requestAppLog(key, lines, success, cleaner) {
    $.ajax({
        type: "POST",
        url: "./python_ajax.php?ajax=python&acc=get_app_log",
        data: 'key=' + key + '&lines=' + lines,
        complete: function (response) {
            let resp_data = {}
            try {
                resp_data = response.hasOwnProperty('responseJson') ? response.responseJson : JSON.parse(response.responseText);
            } catch (error) {
                $.gritter.add({
                    title: 'Error',
                    text: 'An unknown error ocurred.',
                    time: 3500,
                    close_icon: '',
                    icon: 'icomoon-icon-power',
                    class_name: 'error-notice'
                });
                cleaner();
                return;
            }
            if (resp_data.hasOwnProperty('result') && resp_data.result === 'success') {
                success(resp_data);
            } else {
                let message_error = 'An unknown error ocurred.';
                if (resp_data.hasOwnProperty('code')) {
                    if (resp_data.code == 2) {
                        message_error = '';
                    } else if (resp_data.code == 1) {
                        message_error = 'Invalid application';
                    }
                }
                $.gritter.add({
                    title: 'Error',
                    text: message_error,
                    time: 3500,
                    close_icon: '',
                    icon: 'icomoon-icon-power',
                    class_name: 'error-notice'
                });
                cleaner();
            }
        }
    });
}
function sendpipInstallApp(key, success, cleaner) {
    $.ajax({
        type: "POST",
        url: "./python_ajax.php?ajax=python&acc=app_pipinstall",
        data: 'key=' + key,
        complete: function (response) {
            let resp_data = {}
            try {
                resp_data = response.hasOwnProperty('responseJson') ? response.responseJson : JSON.parse(response.responseText);
            } catch (error) {
                $.gritter.add({
                    title: 'Error',
                    text: 'An unknown error ocurred.',
                    time: 3500,
                    close_icon: '',
                    icon: 'icomoon-icon-power',
                    class_name: 'error-notice'
                });
                cleaner();
                return;
            }
            if (resp_data.hasOwnProperty('result') && resp_data.result === 'success') {
                success(resp_data);
            } else {
                let message_error = 'An unknown error ocurred.';
                if (resp_data.hasOwnProperty('code')) {
                    if (resp_data.code == 2) {
                        message_error = '';
                    } else if (resp_data.code == 1) {
                        message_error = '';
                    }
                }
                $.gritter.add({
                    title: 'Error',
                    text: message_error,
                    time: 3500,
                    close_icon: '',
                    icon: 'icomoon-icon-power',
                    class_name: 'error-notice'
                });
                cleaner();
            }
        }
    });
}
function handleAppStatus(action, success, cleaner) {
    $.ajax({
        type: "POST",
        url: "./python_ajax.php?ajax=python&acc=app_status",
        data: 'action=' + action,
        complete: function (response) {
            let resp_data = {}
            try {
                resp_data = response.hasOwnProperty('responseJson') ? response.responseJson : JSON.parse(response.responseText);
            } catch (error) {
                $.gritter.add({
                    title: 'Error',
                    text: 'An unknown error ocurred.',
                    time: 3500,
                    close_icon: '',
                    icon: 'icomoon-icon-power',
                    class_name: 'error-notice'
                });
                cleaner();
                return;
            }
            if (resp_data.hasOwnProperty('result') && resp_data.result === 'success') {
                success(resp_data);
            } else {
                let message_error = 'An unknown error ocurred.';
                if (resp_data.hasOwnProperty('code')) {
                    if (resp_data.code == 2) {
                        message_error = 'Startup file does not exists!';
                    } else if (resp_data.code == 1) {
                        message_error = 'Invalid application';
                    }
                }
                $.gritter.add({
                    title: 'Error',
                    text: message_error,
                    time: 3500,
                    close_icon: '',
                    icon: 'icomoon-icon-power',
                    class_name: 'error-notice'
                });
                cleaner();
            }
        }
    });
}
function requestStatusChanges(success) {
    $.ajax({
        type: "POST",
        url: "./python_ajax.php?ajax=python&acc=status_listener",
        complete: function (response) {
            let resp_data = {}
            try {
                resp_data = response.hasOwnProperty('responseJson') ? response.responseJson : JSON.parse(response.responseText);
            } catch (error) {
                return;
            }
            if (resp_data.hasOwnProperty('result') && resp_data.result === 'success') {
                success(resp_data.list);
            }
        }
    });
}
function sendRequestSaveApp(data, success, cleaner) {
    $.ajax({
        type: "POST",
        url: "./python_ajax.php?ajax=python&acc=python_app_save",
        data: data,
        complete: function (response) {
            let resp_data = {}
            try {
                resp_data = response.hasOwnProperty('responseJson') ? response.responseJson : JSON.parse(response.responseText);
            } catch (error) {
                $.gritter.add({
                    title: 'Error',
                    text: 'An unknown error ocurred.',
                    time: 3500,
                    close_icon: '',
                    icon: 'icomoon-icon-power',
                    class_name: 'error-notice'
                });
                cleaner();
                return;
            }
            if (resp_data.hasOwnProperty('result') && resp_data.result === 'success') {
                $.gritter.add({
                    title: 'Success',
                    text: 'Application was saved successfully.',
                    time: 5500,
                    close_icon: '',
                    icon: 'icomoon-icon-power',
                    class_name: 'success-notice'
                });
                success(resp_data);
            } else {
                let message_error = 'An unknown error ocurred.';
                if (resp_data.hasOwnProperty('code')) {
                    if (resp_data.code == 1) {
                        message_error = 'Invalid appication path';
                    } else if (resp_data.code == 2) {
                        message_error = 'Invalid python Version';
                    } else if (resp_data.code == 3) {
                        message_error = 'Invalid domain';
                    } else if (resp_data.code == 4) {
                        message_error = 'Invalid APP';
                    }
                }
                $.gritter.add({
                    title: 'Error',
                    text: message_error,
                    time: 3500,
                    close_icon: '',
                    icon: 'icomoon-icon-power',
                    class_name: 'error-notice'
                });
                cleaner();
            }
        }
    });
}
function loadpythonAppInfo(app_key, success, cleaner) {
    $.ajax({
        type: "POST",
        url: "./python_ajax.php?ajax=python&acc=python_app_info",
        data: 'key_id=' + app_key,
        complete: function (response) {
            let resp_data = {}
            try {
                resp_data = response.hasOwnProperty('responseJson') ? response.responseJson : JSON.parse(response.responseText);
            } catch (error) {
                $.gritter.add({
                    title: 'Error',
                    text: 'An unknown error ocurred.',
                    time: 3500,
                    close_icon: '',
                    icon: 'icomoon-icon-power',
                    class_name: 'error-notice'
                });
                cleaner();
                return;
            }
            if (resp_data.hasOwnProperty('result') && resp_data.result === 'success') {
                success(resp_data);
            } else {
                let message_error = 'An unknown error ocurred.';
                if (resp_data.hasOwnProperty('code')) {
                    if (resp_data.code == 2) {
                        message_error = '';
                    } else if (resp_data.code == 1) {
                        message_error = '';
                    }
                }
                $.gritter.add({
                    title: 'Error',
                    text: message_error,
                    time: 3500,
                    close_icon: '',
                    icon: 'icomoon-icon-power',
                    class_name: 'error-notice'
                });
                cleaner();
            }
        }
    });
}
function loadpythonAppList(success){
    $.ajax({
        type: "POST",
        url: "./python_ajax.php?ajax=python&acc=python_apps",
        complete: function (response) {
            let resp_data = {}
            try {
                resp_data = response.hasOwnProperty('responseJson') ? response.responseJson : JSON.parse(response.responseText);
            } catch (error) {
                $.gritter.add({
                    title: 'Error',
                    text: 'An unknown error ocurred.',
                    time: 3500,
                    close_icon: '',
                    icon: 'icomoon-icon-power',
                    class_name: 'error-notice'
                });
                return;
            }
            if (resp_data.hasOwnProperty('result') && resp_data.result === 'success') {
                app_list = resp_data.list;
                renderFormApps(resp_data.domains, resp_data.users);
                success();
            } else {
                let message_error = 'An unknown error ocurred.';
                if (resp_data.hasOwnProperty('code')) {
                    if (resp_data.code == 2) {
                        message_error = '';
                    } else if (resp_data.code == 1) {
                        message_error = '';
                    }
                }
                $.gritter.add({
                    title: 'Error',
                    text: message_error,
                    time: 3500,
                    close_icon: '',
                    icon: 'icomoon-icon-power',
                    class_name: 'error-notice'
                });
            }
        }
    });
}

// SEPARATE FILE
