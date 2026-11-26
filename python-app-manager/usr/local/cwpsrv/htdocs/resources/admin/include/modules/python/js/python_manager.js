function renderDashboard() {
    let html_list = '';
    let html_select = '';
    if (version_list.length > 0) {
        let html_content = '';
        index = 1;
        version_list.forEach(function (version) {
            html_content += '<tr class="python-ver-item-tr' + (version.default === true ? ' ver-default' : '') + '" id="_python_version_item_' + index + '">' +
                '<td>' + version.ver_name + '</td>' +
                '<td>' +
                '<span class="label label-success python-default-label">Default version</span>' +
                '<button class="label label-primary python-ver-overable python-set-default-label" data-version="' + version.ver + '" onclick="setAsDefaultVersion(this)">' +
                '<i class="fa fa-check" aria-hidden="true"></i> ' +
                '<span>Set as default</span>' +
                '</button>' +
                '</td>' +
                '<td class="text-right python-ver-qty-apps">' + version.qty + '</td>' +
                '<td>' +
                '<div class="python-td-actions">' +
                // '<button class="btn btn-xs btn-primary" onclick="newAppFromVersion(\'' + version.ver + '\')"><i class="fa fa-plus"></i> New App</button>' + 
                '<button class="btn btn-xs btn-info" data-path="' + version.path + '" onclick="copypythonPath(this)"><i class="fa fa-copy"></i> Copy path</button>' +
                '<button class="btn btn-xs btn-danger"' + (version.default === true ? ' disabled' : '') + ' onclick="modalUninstallConfirm(this)" data-version-name="' + version.ver_name + '" data-version="' + version.ver + '"><i class="fa fa-trash"></i> Delete</button>' +
                '</div>' +
                '</td>' +
                '</tr>';
            index++;
            html_select += '<option value="' + version.ver + '"' + (version.default === true ? ' selected' : '') + '>' + version.ver + '</option>';
        });
        html_list = '<table class="table python_version_table table-striped table-bordered table-hover">' +
            '<thead>' +
            '<tr role="row">' +
            '<th>Version</th>' +
            '<th style="width:140px">Default</th>' +
            '<th style="width:140px" class="text-right">Apps Quantity</th>' +
            '<th style="width:150px">Actions</th>' +
            '</tr>' +
            '</thead>' +
            '<tbody id="contenttr">' +
            html_content +
            '</tbody>' +
            '</table>';
        $('#_python_app_form_python').html('<select id="_python_app_form_python_select" class="form-control">' + html_select + '</select>');

    } else {
        html_list = '<div class="python-empty-list-version">' +
            '<h4>None python version installed.</h4>' +
            '<button class="btn btn-primary" onclick="installationModal()">' +
            '<i class="fa fa-download"></i> ' +
            'Install now'
        '</button>' +
            '</div>';
        let html_install_ver_first = '<span class="python-select-user-empty" onclick="installpythonVerFromAppForm()" id="_apps_form_install_python">' +
            '<span>First install a python version</span>' +
            '<input type="hidden" class="required-data" data-error-place="#_apps_form_install_python" value="">' +
            '</span>';
        $('#_python_app_form_python').html(html_install_ver_first);
    }
    $('#_python_main_table_wrapper').html(html_list);
    if (version_list.length > 0) {
        ver_list_table = $('.python_version_table').DataTable({
            "dom": "<'row'<'col-sm-12'tr>>",
            columnDefs: [
                { targets: [1, 2, 3], orderable: false }
            ]
        });
    }
    $('#_python_main_loader').fadeOut('fast', function () {
        $('#_python_main_table').fadeIn('fast', function () {
            setTimeout(function () {
                msmc_width = $('#_python_main_col').width();
            }, 300);
        });
    });
}
function installpythonVerFromAppForm() {
    $('#_tab_button_installed a').trigger('click');
    setTimeout(function () {
        if ($('#_python_install_btn').is(':visible')) {
            $('#_python_install_btn').trigger('click');
        }
    }, 200);
}
function saveUserConfig(elem) {

    let valid = true;

    $('.port-range-input').each(function () {
        if ($(this).val() == '') {
            valid = false;
            $(this).addClass('error-field');
        }
    });

    if (valid) {

        let data = {
            user_enabled: $('#chk_enable_python_usr').is(':checked'),
            port_range: [
                $('#_port_range_max_').val(),
                $('#_port_range_min_').val()
            ]
        };

        handleButtons(elem, 'fa-floppy-o');

        let request = 'usr_config=' + JSON.stringify(data);

        setpythonUserConfig(request, function (resp) {
            console.log('SAVE RESPONSE:', resp);
            handleButtons(elem, 'fa-floppy-o', true);
        });

    } else {

        $.gritter.add({
            title: 'Required data',
            text: 'Required fields are marked in red',
            time: 3500,
            close_icon: '',
            icon: 'icomoon-icon-power',
            class_name: 'error-notice'
        });
    }
}
function setInputFilter(textbox, inputFilter) {
    ["input", "keydown", "keyup", "mousedown", "mouseup", "select", "contextmenu", "drop"].forEach(function (event) {
        textbox.addEventListener(event, function () {
            if (inputFilter(this.value)) {
                this.oldValue = this.value;
                this.oldSelectionStart = this.selectionStart;
                this.oldSelectionEnd = this.selectionEnd;
            } else if (this.hasOwnProperty("oldValue")) {
                this.value = this.oldValue;
                this.setSelectionRange(this.oldSelectionStart, this.oldSelectionEnd);
            } else {
                this.value = "";
            }
        });
    });
}
function setAsDefaultVersion(elem) {
    let version = $(elem).data('version');
    let tr = $(elem).closest('tr');
    tr.addClass('deleting_tr');
    tr.find('.btn').prop('disabled', true);
    $('.python-set-default-label').removeClass('python-ver-overable').prop('disabled', true);
    $(elem).addClass('python-ver-overable-fixed');
    handleButtons(elem, 'fa-check');
    $(elem).find('span').text('Setting as default');
    setpythonVerAsDefault(version, function () {
        tr.removeClass('deleting_tr');
        tr.find('.btn-info').prop('disabled', false);
        $('.python-ver-item-tr.ver-default').find('.btn-danger').prop('disabled', false);
        $('.python-ver-item-tr.ver-default').removeClass('ver-default');
        tr.addClass('ver-default');
        handleButtons(elem, 'fa-check', true);
        $(elem).find('span').text('Set as default');
        $(elem).removeClass('python-ver-overable-fixed');
        $('.python-set-default-label').addClass('python-ver-overable').prop('disabled', false);
    }, function () {
        tr.removeClass('deleting_tr');
        tr.find('.btn').prop('disabled', false);
        handleButtons(elem, 'fa-check', true);
        $(elem).find('span').text('Set as default');
        $(elem).removeClass('python-ver-overable-fixed');
        $('.python-set-default-label').addClass('python-ver-overable').prop('disabled', false);
    });
}
function copypythonPath(elem) {
    $('#_python_ver_path_copy').val($(elem).data('path')).show();
    var copyText = document.getElementById("_python_ver_path_copy");

    /* Select the text field */
    copyText.select();
    copyText.setSelectionRange(0, 99999); /* For mobile devices */

    /* Copy the text inside the text field */
    document.execCommand("copy");
    $('#_python_ver_path_copy').hide();
}
function installationModal() {
    if (!version_availables || version_availables.length === 0) {
        loadAvailableVersionToInstall(function () {
            $('#modal_pyenv_install').modal('hide');
        });
        $('#modal_pyenv_install').modal('show');
        return false;
    }
    renderInstallableVersions();
    $('#modal_pyenv_install').modal('show');
}
function installpyenv(elem) {
    handleButtons(elem, 'fa-download');
    sendInstallpyenv(function (data) {
        version_list = data.list
        renderDashboard();
        $('#_python_pyenv_not_installed').slideUp('fast', function () {
            handleButtons(elem, 'fa-download', true);
            $('#_python_main_screen').slideDown('fast');
        });
    }, function () {
        handleButtons(elem, 'fa-download', true);
    });
}
function renderInstallableVersions() {
    let html_content = '';
    let index = 1;
    // version_availables.forEach(function(version){
    for (const ver_number in version_availables) {
        let version = version_availables[ver_number];
        let exists = version_list.find(function (ver_ins) {
            return ver_ins.ver === version.ver;
        });
        if (exists === undefined) {
            html_content += '<li>' +
                '<div class="checkbox-custom">' +
                '<input class="python-ver-toinstall" onchange="handleBtnModalInstall()" type="checkbox" id="_ver_toinstall_' + index + '" value="' + version.ver_name + '">' +
                '<label for="_ver_toinstall_' + index + '">' +
                'Version <b>' + version.ver_name + '</b>' +
                '</label>' +
                '</div>' +
                '</li>';
            index++;
        }
    };
    if (html_content != '') {
        html_content = '<div class="python-heading">' +
            '<h5>Select versions to install</h5>' +
            '</div>' +
            '<div class="modal-installer-separator">' +
            '<div class="checkbox-custom">' +
            '<input onchange="checkAllToInstall(this)" type="checkbox" id="_ver_toinstall_all">' +
            '<label id="_python_install_label" for="_ver_toinstall_all">' +
            'Check all versions' +
            '</label>' +
            '</div>' +
            '</div>' +
            '<div class="python-ul-install-wrapper">' +
            '<ul class="python-ul-install">' + html_content + '</ul>' +
            '</div>';
    } else {
        html_content = '<div class="python-versions-all-installed">' +
            '<h4>All version are installed.</h4>' +
            '</div>';
    }
    $('#_pyenv_install_version_list').html(html_content);
}
function checkAllToInstall(elem) {
    if ($(elem).is(':checked')) {
        $('.python-ver-toinstall').prop('checked', true);
        $('#_python_install_label').text('Uncheck all');
    } else {
        $('.python-ver-toinstall').prop('checked', false);
        $('#_python_install_label').text('Check all versions');
    }
    handleBtnModalInstall();
}
function confirmpythonInstall() {
    let data_versions = [];

    $('#modal_pyenv_install').modal('hide');

    $('.python-ver-toinstall:checked').each(function () {
        let ver_pieces = $(this).val().split(' ');
        if (ver_pieces[0] != "") {
            data_versions.push(ver_pieces[0]);
        }
    });

    handleButtons('#_python_install_btn', 'fa-plus');

    let data_install = {
        version: data_versions[0] // send plain string
    };

    sendInstallation(data_install, function () {
        handleButtons('#_python_install_btn', 'fa-plus', true);
    });
}
function viewInstallationLogModal() {
    $('#_pyenv_install_log_container').html('').hide();
    $('#_pyenv_install_log_loader').show();
    $('#modal_pyenv_install_log').modal('show');
}
function handleBtnModalInstall() {
    $('#_btn_mk_python_install').prop('disabled', $('.python-ver-toinstall:checked').length > 0 ? false : true);
}
function handleButtons(elem, icon_fa, type) {
    let icon = $(elem).find('.fa');
    if (type == undefined) {
        $(elem).addClass('disabled');
        $(elem).prop('disabled', true);
        icon.removeClass(icon_fa);
        icon.addClass('fa-spinner fa-spin');
    } else {
        icon.removeClass('fa-spinner fa-spin');
        icon.addClass(icon_fa);
        $(elem).removeClass('disabled');
        $(elem).prop('disabled', false);
    }
}
function updateLogModal(lines) {
    log_install_lines = log_install_lines.concat(lines);
    function updateLogContainer() {
        logs_modal_time = setTimeout(function () {
            if (log_install_lines_index < log_install_lines.length) {
                let log_line = '<p>' + log_install_lines[log_install_lines_index] + '</p>';
                if (log_install_lines_index == 0) {
                    $('#_pyenv_install_log_container').html(log_line);
                    $('#_pyenv_install_log_loader').fadeOut('fast', function () {
                        $('#_pyenv_install_log_container').fadeIn('fast');
                    });
                } else {
                    $('#_pyenv_install_log_container').append(log_line);
                    $("#_pyenv_install_log_container p").last().attr("tabindex", -1).focus();
                }
                log_install_lines_index++;
                updateLogContainer();
            } else {
                logs_modal_time = null;
            }
        }, 50);
    }
    if (logs_modal_time === null) {
        updateLogContainer();
    }
}
function modalUninstallConfirm(elem) {
    let version_name = $(elem).data('version-name');
    $('#_python_del_alert_version').text(version_name);
    $('#_python_confirmation_del_btn').unbind('click');
    $('#_python_confirmation_del_btn').click(function () {
        unistallpythonComfirmed(elem);
    });
    $('#modal_pyenv_uninstall_confirm').modal('show');
}
function confirmRemoveCWPpython() {
    $('#modal_pyenv_uninstall_cwppython').modal('show');
}
function removeCWPpythonConfirmed() {
    $('#modal_pyenv_uninstall_cwppython').modal('hide');
    slideToggle('#_pyenv_uninstall_all_loader', '#_python_main_screen');
    sendWholeDeletionRequest(function () {
        slideToggle('#_python_pyenv_not_installed', '#_pyenv_uninstall_all_loader');
    });
}
function unistallpythonComfirmed(elem) {
    let tr = $(elem).closest('tr');
    // let apps_qty = parsetInt(tr.find('.python-ver-qty-apps').text());
    // if (apps_qty > 0){
    //     $.gritter.add({
    //         title: 'Apps found!',
    //         text: '',
    //         time: 3500,
    //         close_icon: '',
    //         icon: 'icomoon-icon-power',
    //         class_name: 'error-notice'
    //     });
    //     $('#modal_pyenv_uninstall_confirm').modal('hide');
    //     return;
    // }
    let version = $(elem).data('version');
    tr.addClass('deleting_tr');
    handleButtons(elem, 'fa-trash');
    tr.find('.btn').prop('disabled', true);
    $('#modal_pyenv_uninstall_confirm').modal('hide');
    sendUninstallpython(version, function () {
        let ver_index = version_list.findIndex(function (ver) {
            return ver.ver == version;
        });
        version_list.splice(ver_index, 1);
        tr.slideUp('fast', function () {
            ver_list_table.row(this).remove().draw();
        })
    }, function () {
        tr.removeClass('deleting_tr');
        handleButtons(elem, 'fa-trash', true);
        tr.find('.btn').prop('disabled', false);
    });
}
function installpythonResponse(resp_data) {
    if (resp_data.running === false) {
        $.gritter.add({
            title: 'Success',
            text: 'All python versions were installed successfully',
            time: 5500,
            close_icon: '',
            icon: 'icomoon-icon-power',
            class_name: 'success-notice'
        });
        $('#_python_installing_log_loader').fadeOut('fast', function () {
            $('#_python_install_btn').fadeIn('fast');
        });
        version_list = resp_data.list;
        renderDashboard();
        if (resp_data.lines.length > 0) {
            updateLogModal(resp_data.lines)
        }
        return;
    } else if (resp_data.lines.length > 0) {
        updateLogModal(resp_data.lines)
    }
    setTimeout(function () {
        checkInstallationProcess();
    }, 1000);
}
function checkInstallationProcess() {
    $.ajax({
        type: "POST",
        url: "./python_ajax.php?ajax=python&acc=python_install_status",
        data: 'verbose=' + ($('#modal_pyenv_install_log').is(':visible') ? '1' : 0),
        complete: function (response) {
            let resp_data = {}
            try {
                resp_data = response.hasOwnProperty('responseJson') ? response.responseJson : JSON.parse(response.responseText);
            } catch (error) {
                setTimeout(function () {
                    checkInstallationProcess()
                }, 1000);
                return;
            }
            if (resp_data.hasOwnProperty('result') && resp_data.result === 'success') {
                installpythonResponse(resp_data);
                return;
            }
            setTimeout(function () {
                checkInstallationProcess()
            }, 1000);
        }
    });
}
function setpythonUserConfig(data, cleaner) {
    $.ajax({
        type: "POST",
        url: "./python_ajax.php?ajax=python&acc=save_usr_config",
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
            if (resp_data.hasOwnProperty('status') && resp_data.status === 'success') {
                $.gritter.add({
                    title: 'Success',
                    text: 'python User panel configurations saved',
                    time: 5500,
                    close_icon: '',
                    icon: 'icomoon-icon-power',
                    class_name: 'success-notice'
                });
                cleaner();
                // 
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
function setpythonVerAsDefault(version, success, cleaner) {
    $.ajax({
        type: "POST",
        url: "./python_ajax.php?ajax=python&acc=set_as_default",
        data: 'version=' + version,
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
                    text: 'Default python version changed',
                    time: 5500,
                    close_icon: '',
                    icon: 'icomoon-icon-power',
                    class_name: 'success-notice'
                });
                success();
                // 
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
function sendInstallpyenv(success, cleaner) {
    $.ajax({
        type: "POST",
        url: "./python_ajax.php?ajax=python&acc=install_pyenv",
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
                    text: 'PIP was successfully installed.',
                    time: 5500,
                    close_icon: '',
                    icon: 'icomoon-icon-power',
                    class_name: 'success-notice'
                });
                success(resp_data);
                // 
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
function sendWholeDeletionRequest(success, cleaner) {
    $.ajax({
        type: "POST",
        url: "./python_ajax.php?ajax=python&acc=whole_uninstall",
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
                    text: 'CWP python engine deleted!',
                    time: 5500,
                    close_icon: '',
                    icon: 'icomoon-icon-power',
                    class_name: 'success-notice'
                });
                success();
                // 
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
function sendUninstallpython(version, success, cleaner) {
    $.ajax({
        type: "POST",
        url: "./python_ajax.php?ajax=python&acc=uninstall_python",
        data: 'version=' + version,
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
                    text: 'python version was successfully uninstalled.',
                    time: 5500,
                    close_icon: '',
                    icon: 'icomoon-icon-power',
                    class_name: 'success-notice'
                });
                success();
                // 
            } else {
                let message_error = 'An unknown error ocurred.';
                if (resp_data.hasOwnProperty('code')) {
                    if (resp_data.code == 2) {
                        message_error = 'python Version not installed.';
                    } else if (resp_data.code == 1) {
                        message_error = 'Default python version can not be uninstalled.';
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
function sendInstallation(data_install, cleaner) {
    $.ajax({
        type: "POST",
        url: "./python_ajax.php?ajax=python&acc=install",
        data: data_install,
        dataType: "json", // ✅ IMPORTANT FIX
        success: function (resp_data) {

            if (resp_data.result === 'success') {
                $('#_python_install_btn').fadeOut('fast', function () {
                    handleButtons('#_python_install_btn', 'fa-plus', true);
                    $('#_python_installing_log_loader').fadeIn('fast');
                    checkInstallationProcess()
                });
            } else {
                $.gritter.add({
                    title: 'Error',
                    text: resp_data.msg || 'unknown error occurred',
                    time: 3500,
                    class_name: 'error-notice'
                });
                cleaner();
            }
        },
        error: function () {
            $.gritter.add({
                title: 'Error',
                text: 'Request failed',
                time: 3500,
                class_name: 'error-notice'
            });
            cleaner();
        }
    });
}
function loadAvailableVersionToInstall(cleaner) {

    try {
        // already provided by PHP handler
        if (!version_availables || version_availables.length === 0) {
            throw new Error("No versions available");
        }

        renderInstallableVersions();

        $('#_pyenv_install_loader').slideUp('fast', function () {
            $('#_pyenv_install_version_list').slideDown('fast');
            $('#modal_pyenv_install .hide-in-modal').slideDown('fast');
        });

        if (typeof cleaner === "function") {
            cleaner();
        }

    } catch (error) {
        $.gritter.add({
            title: 'Error',
            text: error.message || 'Failed to load versions',
            time: 3500,
            icon: 'icomoon-icon-power',
            class_name: 'error-notice'
        });

        if (typeof cleaner === "function") {
            cleaner();
        }
    }
}

function verifyTab(elem) {
    if ($(elem).attr('href') === '#python_apps_tab') {
        $('#_python_main_col').attr('style', '');
        $('#_python_main_col').addClass('col-md-12').removeClass('col-md-9');
        $('#_python_info_col').hide();
    } else if ($('#_tab_button_apps').hasClass('active')) {
        $('#_python_main_col').animate({
            width: msmc_width * .72,
        }, 300, function () {
            $('#_python_main_col').addClass('col-md-9').removeClass('col-md-12');
            $('#_python_info_col').show('fast');
        });
    }
}
function slideToggle(show, hide, callback) {
    $(hide).slideUp('fast', function () {
        if (typeof callback == 'function') {
            callback();
        }
        $(show).slideDown('fast');
    });
}
let msmc_width = null;
$(document).ready(function () {
    renderDashboard();
    if (installing === true) {
        checkInstallationProcess();
    }
    $('#_python_main_screen .nav-tabs a').click(function () {
        verifyTab(this);
    });
    verifyTab('#_tab_button_apps a');
    loadpythonAppList(function () {
        renderpythonAppList();
        $('#_python_apps_list_loader').fadeOut('fast', function () {
            $('#_python_apps_list_wrapper').fadeIn('fast');
        });
        setTimeout(function () {
            listenForStatusChanges();
        }, 5000);
    });
    setInputFilter(document.getElementById("_port_range_max_"), function (value) {
        return /^\d*\.?\d*$/.test(value); // Allow digits and '.' only, using a RegExp
    });
});

//{% include 'js/python_apps.js' %}
//{% include 'js/file_explorer.js' %}
//{% include 'js/python_console.js' %}
