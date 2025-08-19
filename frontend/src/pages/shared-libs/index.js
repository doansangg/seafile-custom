import React, { Component, Fragment } from 'react';
import PropTypes from 'prop-types';
import classnames from 'classnames';
import cookie from 'react-cookies';
import Repo from '../../models/repo';
import { gettext } from '../../utils/constants';
import { seafileAPI } from '../../utils/seafile-api';
import { Utils } from '../../utils/utils';
import ViewModes from '../../components/view-modes';
import ReposSortMenu from '../../components/sort-menu';
import SortOptionsDialog from '../../components/dialog/sort-options';
import { LIST_MODE } from '../../components/dir-view-mode/constants';
import Content from './content';

class SharedLibraries extends Component {
  constructor(props) {
    super(props);
    this.state = {
      loading: true,
      errorMsg: '',
      items: [],
      currentViewMode: localStorage.getItem('sf_repo_list_view_mode') || LIST_MODE,
      sortBy: cookie.load('seafile-repo-dir-sort-by') || 'name', // 'name' or 'time' or 'size'
      sortOrder: cookie.load('seafile-repo-dir-sort-order') || 'asc', // 'asc' or 'desc'
      isSortOptionsDialogOpen: false,
      // SANG DA SUA
      activeTab: 'files' // Thêm activeTab: 'files' hoặc 'folders'
      // SANG DA SUA END
    };
  }

  componentDidMount() {
    console.log('SharedLibraries componentDidMount - props.repoList:', this.props.repoList);
    
    if (!this.props.repoList) {
      console.log('SharedLibraries componentDidMount - calling API listRepos');
      seafileAPI.listRepos({ type: 'shared' }).then((res) => {
        console.log('SharedLibraries componentDidMount - API response:', res);
        console.log('SharedLibraries componentDidMount - res.data.repos:', res.data.repos);
        
        let repoList = res.data.repos.map((item) => {
          console.log('SharedLibraries componentDidMount - mapping item:', item);
          return new Repo(item);
        });
        
        console.log('SharedLibraries componentDidMount - mapped repoList:', repoList);
        
        this.setState({
          loading: false,
          items: Utils.sortRepos(repoList, this.state.sortBy, this.state.sortOrder)
        }, () => {
          console.log('SharedLibraries componentDidMount - state updated, items:', this.state.items);
        });
      }).catch((error) => {
        console.error('SharedLibraries componentDidMount - API error:', error);
        this.setState({
          loading: false,
          errorMsg: Utils.getErrorMsg(error, true)
        });
      });
    } else {
      console.log('SharedLibraries componentDidMount - using props.repoList');
      this.setState({
        loading: false,
        items: this.props.repoList
      }, () => {
        console.log('SharedLibraries componentDidMount - state updated from props, items:', this.state.items);
      });
    }
  }

  sortItems = (sortBy, sortOrder) => {
    cookie.save('seafile-repo-dir-sort-by', sortBy);
    cookie.save('seafile-repo-dir-sort-order', sortOrder);
    this.setState({
      sortBy: sortBy,
      sortOrder: sortOrder,
      items: Utils.sortRepos(this.state.items, sortBy, sortOrder)
    });
  };

  toggleSortOptionsDialog = () => {
    this.setState({
      isSortOptionsDialogOpen: !this.state.isSortOptionsDialogOpen
    });
  };

  // SANG DA SUA
  // Thêm method để chuyển tab
  switchTab = (tab) => {
    this.setState({ activeTab: tab });
  };
  // SANG DA SUA END

  // SANG DA SUA
  // Lọc theo tab dựa trên s_type ('f' hoặc 'd').
  // Nếu dữ liệu chưa có s_type, trả về nguyên danh sách để vẫn hiển thị.
  getFilteredItems = () => {
    const { items, activeTab } = this.state;
    const hasSType = items.some(item => typeof item.s_type !== 'undefined' && item.s_type !== null);
    if (!hasSType) return items;
    return activeTab === 'files'
      ? items.filter(item => item.s_type === 'f')
      : items.filter(item => item.s_type === 'd');
  };
  // SANG DA SUA END

  // SANG DA SUA
  renderContent = (currentViewMode, items = null) => {
    const { inAllLibs = false } = this.props;
    const itemsToRender = items || this.state.items;
    return (
      <Content
        loading={this.state.loading}
        errorMsg={this.state.errorMsg}
        items={itemsToRender}
        sortBy={this.state.sortBy}
        sortOrder={this.state.sortOrder}
        sortItems={this.sortItems}
        inAllLibs={inAllLibs}
        currentViewMode={currentViewMode}
      />
    );
  };
  // SANG DA SUA END

  renderSortIconInMobile = () => {
    return (
      <>
        {(!Utils.isDesktop() && this.state.items.length > 0) && <span className="sf3-font sf3-font-sort action-icon" onClick={this.toggleSortOptionsDialog}></span>}
      </>
    );
  };

  switchViewMode = (newMode) => {
    this.setState({
      currentViewMode: newMode
    }, () => {
      localStorage.setItem('sf_repo_list_view_mode', newMode);
    });
  };

  onSelectSortOption = (sortOption) => {
    const [sortBy, sortOrder] = sortOption.value.split('-');
    this.setState({ sortBy, sortOrder }, () => {
      this.sortItems(sortBy, sortOrder);
    });
  };

  render() {
    const { inAllLibs = false, currentViewMode: propCurrentViewMode } = this.props; // inAllLibs: in 'All Libs'('Files') page
    const { sortBy, sortOrder, currentViewMode: stateCurrentViewMode, activeTab } = this.state;
    const currentViewMode = inAllLibs ? propCurrentViewMode : stateCurrentViewMode;
    
    // SANG DA SUA
    const filteredItems = this.getFilteredItems();
    // SANG DA SUA END

    return (
      <Fragment>
        {inAllLibs ? (
          <>
            <div className={`d-flex justify-content-between mt-3 py-1 ${currentViewMode == LIST_MODE ? 'sf-border-bottom' : ''}`}>
              <h4 className="sf-heading m-0">
                <span className="sf3-font-file sf3-font nav-icon" aria-hidden="true"></span>
                {gettext('Shared with me')}
              </h4>
              {this.renderSortIconInMobile()}
            </div>

            {/* SANG DA SUA */}
            {/* Thêm tabs Files/Folders cho inAllLibs */}
            <div className="shared-tabs-container mb-3" style={{
              borderBottom: '1px solid #e9ecef'
            }}>
              <div className="nav nav-tabs" style={{
                borderBottom: 'none'
              }}>
                <button 
                  className={`nav-link ${activeTab === 'files' ? 'active' : ''}`}
                  onClick={() => this.switchTab('files')}
                  style={{
                    border: 'none',
                    background: 'none',
                    color: activeTab === 'files' ? '#007bff' : '#6c757d',
                    padding: '0.5rem 1rem',
                    marginRight: '0.5rem',
                    borderRadius: '0.25rem 0.25rem 0 0',
                    cursor: 'pointer',
                    borderBottom: activeTab === 'files' ? '2px solid #007bff' : 'none'
                  }}
                >
                  <span className="sf3-font-file sf3-font nav-icon" aria-hidden="true"></span>
                  {gettext('Files')}
                </button>
                <button 
                  className={`nav-link ${activeTab === 'folders' ? 'active' : ''}`}
                  onClick={() => this.switchTab('folders')}
                  style={{
                    border: 'none',
                    background: 'none',
                    color: activeTab === 'folders' ? '#007bff' : '#6c757d',
                    padding: '0.5rem 1rem',
                    marginRight: '0.5rem',
                    borderRadius: '0.25rem 0.25rem 0 0',
                    cursor: 'pointer',
                    borderBottom: activeTab === 'folders' ? '2px solid #007bff' : 'none'
                  }}
                >
                  <span className="sf3-font-folder sf3-font nav-icon" aria-hidden="true"></span>
                  {gettext('Folders')}
                </button>
              </div>
            </div>
            {/* SANG DA SUA END */}

            {/* SANG DA SUA */}
            {this.renderContent(currentViewMode, filteredItems)}
            {/* SANG DA SUA END */}
          </>
        ) : (
          <div className="main-panel-center">
            <div className="cur-view-container">
              <div className="cur-view-path">
                <h3 className="sf-heading m-0">{gettext('Shared with me')}</h3>
                {Utils.isDesktop() && (
                  <div className="d-flex align-items-center">
                    <div className="mr-2">
                      <ViewModes currentViewMode={currentViewMode} switchViewMode={this.switchViewMode} />
                    </div>
                    <ReposSortMenu sortBy={sortBy} sortOrder={sortOrder} onSelectSortOption={this.onSelectSortOption}/>
                  </div>
                )}
                {this.renderSortIconInMobile()}
              </div>
              
              {/* SANG DA SUA */}
              {/* Thêm tabs Files/Folders */}
              <div className="shared-tabs-container mb-3" style={{
                borderBottom: '1px solid #e9ecef'
              }}>
                <div className="nav nav-tabs" style={{
                  borderBottom: 'none'
                }}>
                  <button 
                    className={`nav-link ${activeTab === 'files' ? 'active' : ''}`}
                    onClick={() => this.switchTab('files')}
                    style={{
                      border: 'none',
                      background: 'none',
                      color: activeTab === 'files' ? '#007bff' : '#6c757d',
                      padding: '0.5rem 1rem',
                      marginRight: '0.5rem',
                      borderRadius: '0.25rem 0.25rem 0 0',
                      cursor: 'pointer',
                      borderBottom: activeTab === 'files' ? '2px solid #007bff' : 'none'
                    }}
                  >
                    <span className="sf3-font-file sf3-font nav-icon" aria-hidden="true"></span>
                    {gettext('Files')}
                  </button>
                  <button 
                    className={`nav-link ${activeTab === 'folders' ? 'active' : ''}`}
                    onClick={() => this.switchTab('folders')}
                    style={{
                      border: 'none',
                      background: 'none',
                      color: activeTab === 'folders' ? '#007bff' : '#6c757d',
                      padding: '0.5rem 1rem',
                      marginRight: '0.5rem',
                      borderRadius: '0.25rem 0.25rem 0 0',
                      cursor: 'pointer',
                      borderBottom: activeTab === 'folders' ? '2px solid #007bff' : 'none'
                    }}
                  >
                    <span className="sf3-font-folder sf3-font nav-icon" aria-hidden="true"></span>
                    {gettext('Folders')}
                  </button>
                </div>
              </div>
              {/* SANG DA SUA END */}
              
              <div className={classnames('cur-view-content', 'repos-container', { 'pt-3': currentViewMode != LIST_MODE })}>
                {/* SANG DA SUA */}
                {this.renderContent(currentViewMode, filteredItems)}
                {/* SANG DA SUA END */}
              </div>
            </div>
          </div>
        )}
        {this.state.isSortOptionsDialogOpen &&
        <SortOptionsDialog
          toggleDialog={this.toggleSortOptionsDialog}
          sortBy={this.state.sortBy}
          sortOrder={this.state.sortOrder}
          sortItems={this.sortItems}
        />
        }
      </Fragment>
    );
  }
}

SharedLibraries.propTypes = {
  currentViewMode: PropTypes.string,
  inAllLibs: PropTypes.bool,
  repoList: PropTypes.array,
};

export default SharedLibraries;
